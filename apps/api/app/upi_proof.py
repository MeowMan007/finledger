"""Validate payment screenshots and store a metadata-free JPEG."""

import base64
import binascii
from io import BytesIO

from fastapi import HTTPException, Request
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import Field, ValidationError

from .schemas import Input

MAX_IMAGE_BYTES = 3 * 1024 * 1024
MAX_REQUEST_BYTES = 4 * 1024 * 1024 + 1024


class ProofInput(Input):
    reference: str = Field(pattern=r'^[0-9]{12}$')
    screenshot: str = Field(min_length=1)


async def read_proof(request: Request):
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_REQUEST_BYTES:
            raise HTTPException(413, 'Choose an image under 3 MB')
        body.extend(chunk)
    try:
        return ProofInput.model_validate_json(body)
    except ValidationError as error:
        raise HTTPException(422, 'Enter a 12-digit reference and attach a screenshot') from error


def clean_screenshot(encoded):
    try:
        original = base64.b64decode(encoded, validate=True)
        if len(original) > MAX_IMAGE_BYTES:
            raise HTTPException(413, 'Choose an image under 3 MB')
        with Image.open(BytesIO(original), formats=('PNG', 'JPEG', 'WEBP')) as image:
            if image.width * image.height > 16_000_000 or getattr(image, 'is_animated', False):
                raise ValueError('Size or animation is unsupported')
            image = ImageOps.exif_transpose(image).convert('RGBA')
            image.thumbnail((2400, 2400))
            clean = Image.new('RGB', image.size, 'white')
            clean.paste(image, mask=image.getchannel('A'))
            output = BytesIO()
            clean.save(output, 'JPEG', quality=88)
        return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, binascii.Error, Image.DecompressionBombError) as error:
        raise HTTPException(422, 'Upload a valid PNG, JPEG, or WebP screenshot') from error
