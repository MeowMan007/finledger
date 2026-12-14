"""Compose an amount-specific UPI payment request and encode its QR locally."""

from decimal import Decimal
from urllib.parse import quote, urlencode

import qrcode
from qrcode.image.svg import SvgPathFillImage


def upi_uri(payment, definition):
    return 'upi://pay?' + urlencode({
        'pa': definition['upi_id'],
        'pn': definition['business_name'],
        'am': f'{Decimal(payment.amount) / 100:.2f}',
        'cu': 'INR',
        'tr': payment.id.replace('-', ''),
        'tn': definition['title'],
    }, quote_via=quote)


def qr_svg(uri):
    return qrcode.make(uri, image_factory=SvgPathFillImage).to_string()
