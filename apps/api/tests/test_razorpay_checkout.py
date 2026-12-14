import hashlib
import hmac
import json

from app import collection_pages
from app.models import Journal
from sqlalchemy import func, select
from test_workflows import account, environment


def test_hosted_confirmation_requires_matching_signed_capture(environment, monkeypatch):
    client, sessions = environment
    base = account(client)
    for key, value in {
        'RAZORPAY_WORKSPACE_ID': base.rsplit('/', 1)[-1],
        'RAZORPAY_MODE': 'test',
        'RAZORPAY_KEY_ID': 'rzp_test_fixture',
        'RAZORPAY_KEY_SECRET': 'fixture-key',
        'RAZORPAY_WEBHOOK_SECRET': 'fixture-webhook',
        'RAZORPAY_ACCOUNT_ID': 'acc_fixture',
    }.items():
        monkeypatch.setenv(key, value)

    def create_link(config, payment):
        return {'id': 'plink_fixture', 'short_url': 'https://rzp.io/i/fixture'}

    monkeypatch.setattr(collection_pages, 'get_or_create_link', create_link)
    published = client.post(base + '/payment-pages', json={
        'title': 'Workshop', 'business_name': 'Example Studio',
        'support_email': 'support@example.com',
        'items': [{'name': 'Ticket', 'quantity': 1, 'unit_price': 10000}],
    }, headers={'Idempotency-Key': 'test-hosted-form-0001'})
    assert published.status_code == 201, published.text
    page = published.json()
    submission = client.post(f"/api/v1/public/pages/{page['token']}/submit", json={
        'name': 'Test Customer', 'email': 'payer@example.com', 'page_version': page['id'],
    }, headers={'Idempotency-Key': 'test-hosted-submission-0001'})
    assert submission.status_code == 201, submission.text
    session = '/api/v1/public/sessions/' + submission.json()['token']
    payment_id = client.get(session).json()['reference']
    assert client.post(session + '/test-payment').status_code == 409
    assert client.post(session + '/hosted-checkout').json()['url'] == 'https://rzp.io/i/fixture'
    assert client.get(session + '/receipt.pdf').status_code == 409

    link = {'id': 'plink_fixture', 'reference_id': payment_id, 'amount': 10000,
            'amount_paid': 10000, 'currency': 'INR', 'status': 'paid', 'order_id': 'order_fixture'}
    capture = {'id': 'pay_fixture', 'amount': 10000, 'currency': 'INR',
               'status': 'captured', 'order_id': 'order_fixture', 'method': 'upi'}

    def deliver(payment_details, secret='fixture-webhook'):
        event = {'account_id': 'acc_fixture', 'event': 'payment_link.paid', 'payload': {
            'payment_link': {'entity': link}, 'payment': {'entity': payment_details},
        }}
        body = json.dumps(event).encode()
        signature = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        return client.post('/api/v1/webhooks/razorpay', content=body,
                           headers={'X-Razorpay-Signature': signature})

    assert deliver(capture, secret='incorrect').status_code == 401
    assert deliver({**capture, 'amount': 1}).status_code == 409
    assert deliver({**capture, 'status': 'authorized'}).status_code == 409
    assert client.get(session).json()['state'] == 'pending'
    assert deliver(capture).status_code == 200
    assert deliver(capture).status_code == 200
    assert client.get(session).json()['provider_reference'] == 'pay_fixture'
    assert client.get(session + '/receipt.pdf').content.startswith(b'%PDF')
    with sessions() as db:
        assert db.scalar(select(func.count(Journal.id)).where(Journal.source_id == payment_id)) == 1
