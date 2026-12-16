"""
AES-256-GCM Encryption service for API keys stored at rest.
Ensures zero plain-text storage of sensitive provider credentials.
"""

import os
import base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from config import get_settings

settings = get_settings()

def _get_key() -> bytes:
    """Derive 256-bit key from settings encryption_key string."""
    raw_key = settings.encryption_key.encode('utf-8')
    # Pad or truncate to 32 bytes (256 bits)
    return raw_key.ljust(32, b'\0')[:32]


def encrypt_api_key(api_key: str) -> str:
    """Encrypt plain-text API key returning base64-encoded ciphertext with nonce."""
    if not api_key:
        return ""
    key = _get_key()
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)  # 96-bit nonce for AES-GCM
    ciphertext = aesgcm.encrypt(nonce, api_key.encode('utf-8'), None)
    # Combine nonce + ciphertext
    payload = nonce + ciphertext
    return base64.b64encode(payload).decode('utf-8')


def decrypt_api_key(encrypted_payload: str) -> str:
    """Decrypt base64-encoded payload back to plain-text API key."""
    if not encrypted_payload:
        return ""
    try:
        key = _get_key()
        aesgcm = AESGCM(key)
        data = base64.b64decode(encrypted_payload.encode('utf-8'))
        nonce = data[:12]
        ciphertext = data[12:]
        decrypted = aesgcm.decrypt(nonce, ciphertext, None)
        return decrypted.decode('utf-8')
    except Exception as e:
        raise ValueError(f"Failed to decrypt API key: {str(e)}")
