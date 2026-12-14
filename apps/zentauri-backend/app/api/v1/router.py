from fastapi import APIRouter

from app.api.v1.routes.contact_us import router as forms_router

from app.api.v1.routes.feedback import router as feedback_router

api_router = APIRouter()
api_router.include_router(forms_router, prefix="/contact-us", tags=["contact-us"])

api_router.include_router(feedback_router, prefix="/admin/feedback", tags=["admin"])
