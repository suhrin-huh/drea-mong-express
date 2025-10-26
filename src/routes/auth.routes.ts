import { Router } from "express";
import {
  kakaoLogin,
  kakaoCallback,
  logout,
} from "@/controllers/auth.controller.js";

const router = Router();

/**
 * 카카오 로그인 시작 (사용자를 카카오 로그인 페이지로 리다이렉트)
 */
router.get("/kakao/login", kakaoLogin);

/**
 * 카카오 로그인 콜백 (카카오 서버에서 redirect_uri로 code 전달)
 */
router.get("/kakao/callback", kakaoCallback);

/**
 * 로그아웃
 */
router.post("/logout", logout);

export default router;
