
import os
from pathlib import Path
from datetime import date, time, timedelta
from ipaddress import ip_network
from dotenv import dotenv_values, load_dotenv #import wordpress_api

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=False)

# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/3.2/howto/deployment/checklist/

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.environ.get('DJANGO_DEBUG', 'True').lower() in ('true', '1')



DIRACPULSE_LOCAL_WEB_ORIGINS = (

    'http://localhost:8081',

    'http://127.0.0.1:8081',

    'http://localhost:3000',

    'http://127.0.0.1:3000',

) if DEBUG else ()

DIRACPULSE_DEV_LAN_HOST = os.environ.get('DIRACPULSE_DEV_LAN_HOST', '').strip()

if DEBUG and DIRACPULSE_DEV_LAN_HOST:

    DIRACPULSE_LOCAL_WEB_ORIGINS += (f'http://{DIRACPULSE_DEV_LAN_HOST}:8081',)



ALLOWED_HOSTS = [

    '.tgrwa.in',

    '64.227.149.67',

    'localhost',

    '127.0.0.1',

    '192.168.29.12',

    '192.168.0.124',

]

ALLOWED_HOSTS += os.environ.get('DIRACPULSE_ALLOWED_HOSTS', '').split()

DIRACPULSE_WEB_ORIGINS = os.environ.get('DIRACPULSE_WEB_ORIGINS', '').split()

# Read MSG91 credentials and parameters directly from the backend .env.

_msg91_env = dotenv_values(BASE_DIR / '.env', interpolate=False)

MSG91_AUTH_KEY = (_msg91_env.get('MSG91_AUTH_KEY') or '').strip()

MSG91_TEMPLATE_ID = (_msg91_env.get('MSG91_TEMPLATE_ID') or '65e8726fd6fc053b95688c52').strip()

MSG91_OTP_LENGTH = int(_msg91_env.get('MSG91_OTP_LENGTH') or '4')

MSG91_OTP_EXPIRY = int(_msg91_env.get('MSG91_OTP_EXPIRY') or '5')

del _msg91_env

OTP_RESEND_COOLDOWN_SECONDS = int(os.environ.get('OTP_RESEND_COOLDOWN_SECONDS', '60'))

OTP_MAX_ATTEMPTS = int(os.environ.get('OTP_MAX_ATTEMPTS', '3'))

OTP_PHONE_REQUESTS_PER_HOUR = int(os.environ.get('OTP_PHONE_REQUESTS_PER_HOUR', '5'))

OTP_IP_REQUESTS_PER_HOUR = int(os.environ.get('OTP_IP_REQUESTS_PER_HOUR', '30'))

OTP_IP_VERIFICATIONS_PER_HOUR = int(os.environ.get('OTP_IP_VERIFICATIONS_PER_HOUR', '60'))

OTP_TRUSTED_PROXY_NETWORKS = tuple(

    ip_network(network) for network in os.environ.get('OTP_TRUSTED_PROXY_NETWORKS', '').split()

)

# MSG91 documents a maximum of two resends for a code.

OTP_MAX_RESENDS = int(os.environ.get('OTP_MAX_RESENDS', '2'))

LOGGING = {

    'version': 1,

    'disable_existing_loggers': False,

    'handlers': {'otp_console': {'class': 'logging.StreamHandler'}},

    'loggers': {

        'account.otp': {'handlers': ['otp_console'], 'level': 'INFO', 'propagate': False},

    },

}

if MSG91_OTP_LENGTH != 4:

    raise ValueError('Employee SMS authentication requires MSG91_OTP_LENGTH=4.')

if not (

    1 <= MSG91_OTP_EXPIRY <= 10080

    and 1 <= OTP_RESEND_COOLDOWN_SECONDS < MSG91_OTP_EXPIRY * 60

    and 0 <= OTP_MAX_RESENDS <= 2

    and all(1 <= limit <= 32767 for limit in (

        OTP_MAX_ATTEMPTS, OTP_PHONE_REQUESTS_PER_HOUR,

        OTP_IP_REQUESTS_PER_HOUR, OTP_IP_VERIFICATIONS_PER_HOUR,

    ))

):

    raise ValueError('Invalid employee OTP expiry, cooldown or rate limits.')



# Last accepted attendance second of each workday in Asia/Kolkata.

ATTENDANCE_DAILY_CUTOFF_IST = time.fromisoformat(os.environ.get('ATTENDANCE_DAILY_CUTOFF_IST', '23:59:59'))

if ATTENDANCE_DAILY_CUTOFF_IST.tzinfo is not None or ATTENDANCE_DAILY_CUTOFF_IST.microsecond:

    raise ValueError('ATTENDANCE_DAILY_CUTOFF_IST must be a local time in HH:MM:SS format.')



# Company holidays as space-separated YYYY-MM-DD dates on the IST calendar.

ATTENDANCE_HOLIDAYS_IST = frozenset(

    date.fromisoformat(day) for day in os.environ.get('ATTENDANCE_HOLIDAYS_IST', '').split()

)




 
#BASE_URL = "http://192.168.29.12:8000"
BASE_URL = "http://127.0.0.1:8000"# development
#BASE_URL ="https://tgrwa.in"  #production

#The above lines needs to be changed accordingly in production and developmentenvironment


DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024  # 10MB



AUTH_USER_MODEL = 'account.Account'
# AUTHENTICATION_BACKENDS = (
#     'django.contrib.auth.backends.AllowAllUsersModelBackend',
#     'account.backends.CaseInsensitiveModelBackend',
#     )

AUTHENTICATION_BACKENDS = (
    'account.backends.CaseInsensitiveModelBackend',  # your fixed backend
    'django.contrib.auth.backends.ModelBackend',     # fallback
)



# Application definition

INSTALLED_APPS = [
    'notice',
    'account.apps.AccountConfig',
    'accountAPIs.apps.AccountapisConfig',
    'home.apps.HomeConfig',
    'onlineregistration',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'django_filters',
    'corsheaders',
    'storages',
    'Vehicles',
    'drf_spectacular',
    #'django_extensions',
    # 'rest_framework',
   

]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'myproject.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [os.path.join(BASE_DIR,"templates"),'/home/sammy/myprojectdir/dashboard/templates',os.path.join(BASE_DIR,"build")],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WP_URL = 'http://your-wordpress-app.com/'
BLOG_POSTS_PER_PAGE = 5



WSGI_APPLICATION = 'myproject.wsgi.application'

ASGI_APPLICATION = 'myproject.asgi.application'

# Database
# https://docs.djangoproject.com/en/3.2/ref/settings/#databases


DATABASES = { 
    'default': {
        'ENGINE': 'django.db.backends.postgresql_psycopg2',
        'NAME': 'myproject',
        'USER': 'diracai',
        'PASSWORD': '1234',
        'HOST': '127.0.0.1',   # IMPORTANT
        'PORT': '5433',
    } 
}
# from account.employee_models import EmployeeProfile, EmployeeTicket
# from account import Project

# print("Employees:", EmployeeProfile.objects.count())
# print("Projects:", Project.objects.count())
# print("Tickets:", EmployeeTicket.objects.count())




# Password validation
# https://docs.djangoproject.com/en/3.2/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [('127.0.0.1', 6379)],
        },
    },
}



LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_L10N = True

USE_TZ = True

ALWAYS_UPLOAD_FILES_TO_AWS = os.environ.get("ALWAYS_UPLOAD_FILES_TO_AWS", "True").lower() in ("true", "1")

#This means you are uploding to AWS even when running locally


#if BASE_URL=="http://127.0.0.1:8000":#http://webapp.diracai.com

if ALWAYS_UPLOAD_FILES_TO_AWS:    
   AWS_ACCESS_KEY_ID = os.environ.get("AWS_ACCESS_KEY_ID", "UCW66UXZOVY3QVYQLSEK")
   AWS_SECRET_ACCESS_KEY = os.environ.get("AWS_SECRET_ACCESS_KEY", "")
   AWS_STORAGE_BUCKET_NAME = os.environ.get("AWS_STORAGE_BUCKET_NAME", "edrspace")
   AWS_S3_ENDPOINT_URL = os.environ.get("AWS_S3_ENDPOINT_URL", "https://sgp1.digitaloceanspaces.com")
   AWS_S3_CUSTOM_DOMAIN = (
      os.environ.get(
         "AWS_S3_CUSTOM_DOMAIN",
         f"{AWS_STORAGE_BUCKET_NAME}.sgp1.digitaloceanspaces.com",
      ).strip()
      or None
   )
   AWS_QUERYSTRING_AUTH = False
   AWS_DEFAULT_ACL = 'public-read'
   AWS_S3_OBJECT_PARAMETERS = {
      'CacheControl': 'max-age=86400',
   }
   AWS_LOCATION = os.environ.get("AWS_LOCATION", "edrcontainer1")
   STATIC_URL = f"{AWS_S3_ENDPOINT_URL.rstrip('/')}/{AWS_STORAGE_BUCKET_NAME}/{AWS_LOCATION}/"
   STATICFILES_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'
   DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'

import sys
if 'test' in sys.argv:
    DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'




#twillio credentials to send SMS to phone
ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "")



#to be used if you load files locally
if not ALWAYS_UPLOAD_FILES_TO_AWS:
   STATIC_URL = '/static/'

MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media_cdn')

STATICFILES_DIRS = [
    os.path.join(BASE_DIR, 'static'),
   # os.path.join(BASE_DIR,'build/static')
]

#STATIC_ROOT = os.path.join(BASE_DIR, 'static_cdn')

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'account.authentication.CookieJWTAuthentication',
        'account.authentication.DiracPulseJWTAuthentication',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    "DEFAULT_THROTTLE_RATES": {
        "blog_comments": "10/min",
    },
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'DiracAI API',
    'DESCRIPTION': 'DiracAI Backend API Documentation',
    'VERSION': '2.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
}





# Default primary key field type
# https://docs.djangoproject.com/en/3.2/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
#EMAIL_HOST_PASSWORD = 'Bibhu12345^'
#EMAIL_HOST_PASSWORD = 'yjnadnopluupwics'
#if DEBUG:
# EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'

#https://myaccount.google.com/lesssecureapps
#https://accounts.google.com/b/0/displayunlockcaptcha
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = '587'
EMAIL_HOST_USER = 'dicelpip@gmail.com'
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
DEFAULT_FROM_EMAIL = 'dicelpip@gmail.com'
CONTACT_EMAIL = 'contact@diracai.com'
EMAIL_USE_TLS = True

# ========== CORS SETTINGS ==========
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = True
CORS_EXPOSE_HEADERS = ["Retry-After"]

CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000", 
    "http://127.0.0.1:8000",
    "http://192.168.29.12:8000",
    "https://diracai.com",
    *DIRACPULSE_WEB_ORIGINS,
    *DIRACPULSE_LOCAL_WEB_ORIGINS,
]

# Allowed methods
CORS_ALLOW_METHODS = [
    'DELETE',
    'GET', 
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

# Allowed headers
CORS_ALLOW_HEADERS = [

    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]



SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60000),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=50),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': False,

    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'VERIFYING_KEY': None,
    'AUDIENCE': None,
    'ISSUER': None,
    'JWK_URL': None,
    'LEEWAY': 0,

    'AUTH_HEADER_TYPES': ('Bearer', 'JWT'),
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
    'USER_AUTHENTICATION_RULE': 'rest_framework_simplejwt.authentication.default_user_authentication_rule',

    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
    'TOKEN_TYPE_CLAIM': 'token_type',
    'JTI_CLAIM': 'jti',
    'SLIDING_TOKEN_REFRESH_EXP_CLAIM': 'refresh_exp',
    'SLIDING_TOKEN_LIFETIME': timedelta(minutes=5),
    'SLIDING_TOKEN_REFRESH_LIFETIME': timedelta(days=1),
}













