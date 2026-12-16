from urllib.parse import parse_qs, urlsplit

from test_collection_pages import definition
from test_workflows import account, environment


def test_direct_upi_qr_tracks_only_merchant_confirmed_credits(environment):
    client, _ = environment
    workspace = account(client)
    page = client.post(workspace + '/payment-pages', json={
        **definition(), 'upi_id': 'studio@bank',
    }, headers={'Idempotency-Key': 'publish-direct-upi-0001'}).json()

    def submit(key):
        response = client.post('/api/v1/public/pages/' + page['token'] + '/submit', json={
            'name': 'Test Payer', 'email': 'payer@example.com', 'page_version': page['id'],
            'answers': {'company': 'Studio'},
        }, headers={'Idempotency-Key': key})
        assert response.status_code == 201, response.text
        return '/api/v1/public/sessions/' + response.json()['token']

    session = submit('submit-direct-upi-0001')
    state = client.get(session).json()
    assert state['mode'] == 'upi_direct'
    uri = urlsplit(state['upi_uri'])
    params = parse_qs(uri.query)
    assert (uri.scheme, uri.netloc) == ('upi', 'pay')
    assert params['pa'] == ['studio@bank']
    assert params['am'] == [f"{state['amount'] // 100}.{state['amount'] % 100:02}"]
    assert params['cu'] == ['INR']
    assert b'<svg' in client.get(session + '/upi-qr.svg').content
    assert client.post(session + '/test-payment').status_code == 409
    reference = {'reference': '123456789012'}
    assert client.post(session + '/upi-reference', json=reference).status_code == 200
    assert client.get(session + '/receipt.pdf').status_code == 409
    overview = workspace + '/overview?source=live'
    assert client.get(overview).json()['pending'] == state['amount']
    confirm = workspace + '/payments/' + state['reference'] + '/confirm-upi'
    assert client.post(confirm, json={'reference': '123456789013'}).status_code == 409
    assert client.post(confirm, json=reference).status_code == 200
    assert client.post(confirm, json=reference).status_code == 200
    assert client.get(overview).json()['captured'] == state['amount']
    assert client.get(workspace + '/overview?source=test').json()['captured'] == 0
    assert client.get(session + '/receipt.pdf').content.startswith(b'%PDF')

    other = submit('submit-direct-upi-0002')
    assert client.post(other + '/upi-reference', json=reference).status_code == 200
    other_id = client.get(other).json()['reference']
    duplicate = workspace + '/payments/' + other_id + '/confirm-upi'
    assert client.post(duplicate, json=reference).status_code == 409
    assert client.get(other).json()['state'] == 'pending'


def test_upi_screenshot_is_private_and_does_not_mark_bill_paid(environment):
    from base64 import b64encode
    from io import BytesIO

    from PIL import Image

    client, _ = environment
    workspace = account(client)
    page = client.post(workspace + '/payment-pages', json={
        **definition(), 'upi_id': 'studio@bank',
    }, headers={'Idempotency-Key': 'publish-upi-proof-0001'}).json()
    result = client.post('/api/v1/public/pages/' + page['token'] + '/submit', json={
        'name': 'Test Payer', 'email': 'payer@example.com', 'page_version': page['id'],
        'answers': {'company': 'Studio'},
    }, headers={'Idempotency-Key': 'submit-upi-proof-0001'})
    assert result.status_code == 201, result.text
    session = '/api/v1/public/sessions/' + result.json()['token']
    payment = client.get(session).json()
    merchant = workspace + '/payments/' + payment['reference']
    body = {'reference': '123456789012', 'screenshot': b64encode(b'not an image').decode()}
    assert client.post(session + '/upi-proof', json=body).status_code == 422
    image = BytesIO()
    Image.new('RGB', (80, 60), 'white').save(image, 'PNG')
    body['screenshot'] = b64encode(image.getvalue()).decode()
    assert client.post(session + '/upi-proof', json=body).status_code == 200
    assert client.get(session).json()['upi_proof_received']
    assert client.get(session).json()['state'] == 'pending'
    proof_rows = client.get(workspace + '/payments?status=proof&search=123456789012').json()
    assert [row['id'] for row in proof_rows['items']] == [payment['reference']]
    assert client.get(workspace + '/payments?status=pending').json()['total'] == 0
    assert client.post(merchant + '/confirm-upi', json={'reference': body['reference']}).status_code == 409
    assert client.post(session + '/upi-reference', json={'reference': '123456789013'}).status_code == 409
    assert client.get(session + '/receipt.pdf').status_code == 409
    overview = client.get(workspace + '/overview?source=live').json()
    assert overview['captured'] == 0
    assert overview['proof_count'] == 1
    screenshot = client.get(merchant + '/upi-proof')
    assert screenshot.status_code == 200
    assert screenshot.headers['Content-Type'] == 'image/jpeg'
    assert Image.open(BytesIO(screenshot.content)).size == (80, 60)
    other_workspace = account(client, 'other@example.org')
    assert client.get(merchant + '/upi-proof').status_code == 404
    outside = other_workspace + '/payments/' + payment['reference'] + '/upi-proof'
    assert client.get(outside).status_code == 404
