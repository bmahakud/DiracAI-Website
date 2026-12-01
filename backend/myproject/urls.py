"""myproject URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/3.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from account.employee_views import DiracPulseAwareRefreshView
from account.auth_views import AdminTokenObtainPairView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),
    
    # ✅ CRITICAL: Include account URLs at root
    path('', include('account.urls')),
    
    # Home app
    path('', include('home.urls')),
    
    # OpenAPI/Swagger
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema')),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema')),
    
    # JWT Authentication
    path('api/token/', AdminTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', DiracPulseAwareRefreshView.as_view(), name='token_refresh'),
    
    # Other APIs
    path('api/', include('accountAPIs.urls', namespace='account-api')),
    path('api/onlineregistration/', include('onlineregistration.urls')),
    path('api/notice/', include('notice.urls')),
    
    # DRF Auth URLs
    path('api-auth/', include('rest_framework.urls', namespace='rest_framework')),
    path('api/permits/', include('Vehicles.urls')),
]

# Add media URLs in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
