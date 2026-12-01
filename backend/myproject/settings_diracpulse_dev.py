"""DiracPulse development settings for a separate PostgreSQL database."""
from .settings import *

DATABASES = {
    'default': {
        **DATABASES['default'],
        'NAME': 'diracpulse_dev',
        'USER': os.environ.get('DIRACPULSE_DB_USER', 'diracai'),
        'PASSWORD': os.environ.get('DIRACPULSE_DB_PASSWORD', ''),
        'HOST': os.environ.get('DIRACPULSE_DB_SOCKET', '127.0.0.1'),
        'PORT': os.environ.get('DIRACPULSE_DB_PORT', '5432'),
    }
}
if not (
    DATABASES['default']['HOST'] == '127.0.0.1'
    or DATABASES['default']['HOST'].startswith('/')
):
    raise ValueError('DiracPulse development requires a local PostgreSQL connection.')

STATIC_URL = '/static/'
STATICFILES_STORAGE = 'django.contrib.staticfiles.storage.StaticFilesStorage'
DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'
MEDIA_ROOT = BASE_DIR / '.diracpulse-dev-media'
