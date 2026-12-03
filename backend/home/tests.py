from django.conf import settings
from django.core.files.storage import Storage
from django.test import SimpleTestCase, override_settings
from storages.backends.s3boto3 import S3Boto3Storage

from account.models import CompanyCertificate
from account.serializers import CompanyCertificateSerializer
from home.models import HeroVideo
from home.serializers import HeroVideoSerializer


class PublicSpacesMediaUrlTests(SimpleTestCase):
    def test_settings_configures_spaces_custom_domain_when_aws_enabled(self):
        if getattr(settings, "ALWAYS_UPLOAD_FILES_TO_AWS", False):
            self.assertEqual(
                getattr(settings, "AWS_S3_CUSTOM_DOMAIN", None),
                f"{settings.AWS_STORAGE_BUCKET_NAME}.sgp1.digitaloceanspaces.com",
            )
            self.assertEqual(settings.AWS_LOCATION, "edrcontainer1")

    @override_settings(
        AWS_ACCESS_KEY_ID="PUBLIC_READ_ONLY_KEY",
        AWS_SECRET_ACCESS_KEY="",
        AWS_STORAGE_BUCKET_NAME="edrspace",
        AWS_S3_ENDPOINT_URL="https://sgp1.digitaloceanspaces.com",
        AWS_S3_CUSTOM_DOMAIN="edrspace.sgp1.digitaloceanspaces.com",
        AWS_LOCATION="edrcontainer1",
        AWS_QUERYSTRING_AUTH=False,
        DEFAULT_FILE_STORAGE="storages.backends.s3boto3.S3Boto3Storage",
    )
    def test_spaces_storage_generates_public_urls_without_secret_key(self):
        storage = S3Boto3Storage()

        self.assertEqual(
            storage.url("certificates/incorporation.png"),
            "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/certificates/incorporation.png",
        )
        self.assertEqual(
            storage.url("hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png"),
            "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png",
        )

    @override_settings(
        AWS_ACCESS_KEY_ID="PUBLIC_READ_ONLY_KEY",
        AWS_SECRET_ACCESS_KEY="",
        AWS_STORAGE_BUCKET_NAME="edrspace",
        AWS_S3_ENDPOINT_URL="https://sgp1.digitaloceanspaces.com",
        AWS_S3_CUSTOM_DOMAIN="edrspace.sgp1.digitaloceanspaces.com",
        AWS_LOCATION="edrcontainer1",
        AWS_QUERYSTRING_AUTH=False,
    )
    def test_certificate_and_hero_serializers_return_public_urls_preserving_location(self):
        storage = S3Boto3Storage()

        cert = CompanyCertificate(name="Certificate Of Incorporation")
        cert.photo.name = "certificates/incorporation.png"
        cert.photo.storage = storage
        cert_data = CompanyCertificateSerializer(cert).data
        self.assertEqual(
            cert_data["photo"],
            "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/certificates/incorporation.png",
        )

        hero_img = HeroVideo(
            media_type="image",
            title="ChatGPT Image Jul 10, 2026, 04_14_48 PM",
        )
        hero_img.image.name = "hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png"
        hero_img.image.storage = storage
        hero_data = HeroVideoSerializer(hero_img).data
        self.assertEqual(
            hero_data["image_url"],
            "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/hero-images/ChatGPT_Image_Jul_10_2026_04_14_48_PM.png",
        )
        self.assertIsNone(hero_data["video_url"])

        hero_vid = HeroVideo(media_type="video", title="Demo Clip")
        hero_vid.video.name = "hero-videos/345600_medium.mp4"
        hero_vid.video.storage = storage
        hero_vid_data = HeroVideoSerializer(hero_vid).data
        self.assertEqual(
            hero_vid_data["video_url"],
            "https://edrspace.sgp1.digitaloceanspaces.com/edrcontainer1/hero-videos/345600_medium.mp4",
        )
        self.assertIsInstance(storage, Storage)
