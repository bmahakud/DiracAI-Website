
"""MSG91 SendOTP, Verify OTP and SMS retry client."""

import http.client
import json
import logging
from urllib.parse import urlencode

from django.conf import settings
from django.views.decorators.debug import sensitive_variables

logger = logging.getLogger('account.otp.msg91')


class MSG91Error(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__(code)


@sensitive_variables()
def _call(operation, method, path, **params):
    auth_key = settings.MSG91_AUTH_KEY
    has_key = bool(auth_key)
    has_template = bool(settings.MSG91_TEMPLATE_ID)
    logger.info('MSG91 configuration operation=%s auth_key_present=%s template_present=%s',
                operation, has_key, has_template)
    if (
        not has_key
        or not has_template
        or settings.MSG91_OTP_LENGTH != 4
        or not 1 <= settings.MSG91_OTP_EXPIRY <= 10080
    ):
        raise MSG91Error('configuration')

    headers = {'Accept': 'application/json', 'authkey': auth_key}
    body = None
    if method == 'POST':
        body = '{}'
        headers['Content-Type'] = 'application/json'
    if operation == 'resend':
        # The retry API documents the key as a query parameter.
        params['authkey'] = auth_key
        headers.pop('authkey')

    connection = http.client.HTTPSConnection(
    'control.msg91.com', timeout=4
)
    try:
        logger.info('MSG91 request started operation=%s', operation)
        connection.request(method, path + '?' + urlencode(params), body=body, headers=headers)
        response = connection.getresponse()
        logger.info('MSG91 response operation=%s http_status=%s', operation, response.status)
        if response.status == 401:
            raise MSG91Error('credentials')
        if response.status == 403:
            raise MSG91Error('access_denied')
        if response.status >= 500 or response.status == 429:
            raise MSG91Error('unavailable')
        payload = json.loads(response.read(16_384))
    except TimeoutError:
        raise MSG91Error('timeout') from None
    except (OSError, ValueError, http.client.HTTPException):
        # Exceptions and provider bodies can include the request URL or secrets.
        raise MSG91Error('unavailable') from None
    finally:
        connection.close()

    if not isinstance(payload, dict):
        raise MSG91Error('unavailable')
    message = str(payload.get('message', '')).strip().lower()
    if 200 <= response.status < 300 and payload.get('type') == 'success':
        if operation == 'verify' and message not in ('otp verified success', 'otp verified successfully'):
            raise MSG91Error('unavailable')
        return payload

    if 'authkey' in message or 'auth key' in message:
        raise MSG91Error('credentials')
    if 'whitelist' in message or 'permission' in message or 'access denied' in message:
        raise MSG91Error('access_denied')
    if 'dlt' in message or 'sender id' in message:
        raise MSG91Error('dlt_or_sender')
    if 'template' in message:
        raise MSG91Error('template')
    if 'credit' in message or 'balance' in message or response.status == 402:
        raise MSG91Error('credits')
    if 'expired' in message:
        raise MSG91Error('expired')
    if operation == 'verify' and ('not match' in message or 'invalid otp' in message):
        raise MSG91Error('invalid')
    if operation == 'resend' and ('max retry' in message or 'retry limit' in message):
        raise MSG91Error('resends_exhausted')
    raise MSG91Error('unavailable')


def send_otp(phone):
    payload = _call(
        'send',
        'POST',
        '/api/v5/otp',
        mobile=phone.removeprefix('+'),
        template_id=settings.MSG91_TEMPLATE_ID,
        otp_length=settings.MSG91_OTP_LENGTH,
        otp_expiry=settings.MSG91_OTP_EXPIRY,
    )

    reference = payload.get('request_id')

    if not isinstance(reference, str) or not reference or len(reference) > 128:
        raise MSG91Error('unavailable')

    return reference


def resend_otp(phone):
    _call('resend', 'GET', '/api/v5/otp/retry', mobile=phone.removeprefix('+'), retrytype='text')


@sensitive_variables()
def verify_otp(phone, otp):
    _call('verify', 'GET', '/api/v5/otp/verify', mobile=phone.removeprefix('+'), otp=otp)
