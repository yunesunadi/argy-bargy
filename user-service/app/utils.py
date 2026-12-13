from pwdlib import PasswordHash
from pwdlib.exceptions import UnknownHashError

password_hash = PasswordHash.recommended() # Argon2


def hash(password: str) -> str:
  return password_hash.hash(password)


def verify(plain_password: str, hashed_password: str) -> bool:
  try:
    return password_hash.verify(plain_password, hashed_password)
  except UnknownHashError: # not an Argon2 hash, so nothing can match it
    return False
