from pydantic import BaseModel, EmailStr, StringConstraints, field_validator
from datetime import datetime
from typing import Annotated, Optional
from urllib.parse import urlsplit

# The frontend enforces the same limits in lib/account-rules.ts. They only
# apply to what is sent in, so older accounts can still be read.
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)]
AboutMe = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
Website = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
NewPassword = Annotated[str, StringConstraints(min_length=8)]

# What anyone may see. Emails stay out of it.
class UserPublic(BaseModel):
  id: int
  name: str
  location: Optional[str] = None
  position: Optional[str] = None
  about_me: Optional[str] = None
  website: Optional[str] = None
  x: Optional[str] = None
  github: Optional[str] = None
  created_at: datetime
  updated_at: datetime

  class Config:
    from_attributes = True

# Only for users themselves.
class UserOut(UserPublic):
  email: EmailStr

class UserCreate(BaseModel):
  name: Name
  email: EmailStr
  password: NewPassword

class UserLogin(BaseModel):
  name: str
  email: EmailStr
  password: str

class Token(BaseModel):
  access_token: str
  token_type: str


class TokenData(BaseModel):
  id: Optional[int] = None

class UserInfo(BaseModel):
  id: int
  name: str
  created_at: datetime

  class Config:
    from_attributes = True

class UserUpdate(BaseModel):
  name: Optional[Name] = None
  location: Optional[ShortText] = None
  position: Optional[ShortText] = None
  about_me: Optional[AboutMe] = None
  website: Optional[Website] = None
  x: Optional[ShortText] = None
  github: Optional[ShortText] = None

  @field_validator("name")
  @classmethod
  def name_not_null(cls, value: Optional[str]) -> str:
    if value is None:
      raise ValueError("name must not be empty")
    return value

  @field_validator("website")
  @classmethod
  def website_is_web_address(cls, value: Optional[str]) -> Optional[str]:
    if not value:
      return value
    url = urlsplit(value)
    if url.scheme not in ("http", "https") or not url.hostname:
      raise ValueError("website must start with http:// or https://")
    return value

class UserUpdateEmail(BaseModel):
  email: EmailStr
  password: str

class UserUpdatePassword(BaseModel):
  old_password: str
  password: NewPassword
