"""Hosted Razorpay links and signed capture confirmation."""

import hashlib
import hmac
import os
import re
from dataclasses import dataclass
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException


@dataclass(frozen=True)
class RazorpayConfig:
    workspace: str
    key: str
    secret: str
    webhook_secret: str
    account: str
    mode: str

    @property
    def evidence(self):
        return 'razorpay_' + self.mode


def configuration():
    workspace = os.getenv('RAZORPAY_WORKSPACE_ID', '').strip()
    if not workspace:
        return None
    mode = os.getenv('RAZORPAY_MODE', 'test')
    key, secret, webhook_secret, account = (
        os.getenv(name, '').strip()
        for name in ('RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET', 'RAZORPAY_ACCOUNT_ID')
    )
    if mode not in ('test', 'live') or not key.startswith(f'rzp_{mode}_') or not all((secret, webhook_secret, account)):
        raise HTTPException(503, 'Hosted payment configuration is incomplete')
    return RazorpayConfig(workspace, key, secret, webhook_secret, account, mode)


def checkout_evidence(org_id):
    if org_id != os.getenv('RAZORPAY_WORKSPACE_ID', '').strip():
        return 'sandbox'
    return configuration().evidence


def signature_matches(raw_body, signature, config):
    if not re.fullmatch(r'[0-9a-f]{64}', signature):
        return False
    expected = hmac.new(config.webhook_secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def get_or_create_link(config, payment):
    """A unique merchant reference recovers links after ambiguous network failures."""
    try:
        with httpx.Client(
            base_url='https://api.razorpay.com/v1',
            auth=(config.key, config.secret), timeout=8,
        ) as client:
            existing = client.get('/payment_links', params={'reference_id': payment.id})
            existing.raise_for_status()
            links = existing.json()['payment_links']
            link = next((item for item in links if item['reference_id'] == payment.id), None)
            if link is None:
                created = client.post('/payment_links', json={
                    'amount': payment.amount,
                    'currency': payment.currency,
                    'reference_id': payment.id,
                    'description': payment.description,
                    'accept_partial': False,
                    'notify': {'sms': False, 'email': False},
                    'reminder_enable': False,
                })
                created.raise_for_status()
                link = created.json()
        checkout_url = urlsplit(link['short_url'])
        if (
            checkout_url.scheme != 'https'
            or checkout_url.netloc not in ('rzp.io', 'rzp.in', 'razorpay.com', 'pay.razorpay.com')
            or not link['id'].startswith('plink_')
            or not link_matches(link, payment)
        ):
            raise ValueError('Unexpected provider link')
        return link
    except (httpx.HTTPError, ValueError, KeyError, TypeError, AttributeError):
        raise HTTPException(502, 'Razorpay checkout could not be opened. Please try again.') from None


def link_matches(link, payment):
    return (
        link.get('reference_id') == payment.id
        and link.get('amount') == payment.amount
        and link.get('currency') == payment.currency
    )
