import type { Request, Response } from "express";
import axios from "axios";
import jwt from "jsonwebtoken";
import { supabase } from "@/supabase/supabaseClient.js";

const ACCESS_TOKEN_EXP = "15m";
const REFRESH_TOKEN_EXP = "7d";

/**
 * /kakao/login
 * 카카오 로그인 시작 (사용자를 카카오 로그인 페이지로 리다이렉트)
 */
export const kakaoLogin = async (req: Request, res: Response) => {
  const kakaoAuthURL = `https://kauth.kakao.com/oauth/authorize?response_type=code&client_id=${process.env.KAKAO_CLIENT_ID}&redirect_uri=${process.env.KAKAO_REDIRECT_URI}`;
  res.redirect(kakaoAuthURL);
};

/**
 * /kakao/callback
 * 카카오 로그인 콜백 (카카오 서버에서 redirect_uri로 code 전달)
 */
export const kakaoCallback = async (req: Request, res: Response) => {
  const { code } = req.query;
  console.log("kakaoCallback code:", code);

  try {
    // 액세스 토큰 요청
    const tokenResponse = await axios.post(
      "https://kauth.kakao.com/oauth/token",
      null,
      {
        params: {
          grant_type: "authorization_code",
          client_id: process.env.KAKAO_CLIENT_ID,
          client_secret: process.env.KAKAO_CLIENT_SECRET,
          redirect_uri: process.env.KAKAO_REDIRECT_URI,
          code,
        },
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }
    );

    const { access_token } = tokenResponse.data;

    // 사용자 정보 요청 (token이 필요)
    const userResponse = await axios.get("https://kapi.kakao.com/v2/user/me", {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const kakaoUser = userResponse.data;
    const oauth_id = kakaoUser.id;

    // 여기서 DB 저장 또는 JWT 발급 가능
    console.log("카카오 사용자 정보:", kakaoUser);

    const { data: existingUser, error } = await supabase
      .from("users")
      .select("*")
      .eq("oauth_type", "kakao")
      .eq("oauth_id", oauth_id)
      .maybeSingle(); // single과 maybeSingle()의 차이

    if (error) {
      console.log("Error message:", error.message);
      console.log("Error code:", error.code);
      console.log("Error details:", error.details);
      console.log("Error hint:", error.hint);
    }

    let userId: number;
    console.log("유저 존재", existingUser);

    if (!existingUser) {
      const nickname = `user_${oauth_id}`;
      const { data: newUser, error: insertError } = await supabase
        .from("users")
        .insert({ nickname, oauth_type: "kakao", oauth_id })
        .select()
        .single();

      if (insertError) throw insertError;
      userId = newUser.id;
    } else {
      userId = existingUser.id;
    }

    // JWT 발급
    console.log("token 발급");
    const accessToken = jwt.sign(
      {
        userId,
        oauth_type: "kakao",
      },
      process.env.ACCESS_SECRET!,
      { expiresIn: ACCESS_TOKEN_EXP }
    );

    const refreshToken = jwt.sign(
      {
        userId,
        oauth_type: "kakao",
      },
      process.env.REFRESH_SECRET!,
      { expiresIn: REFRESH_TOKEN_EXP }
    );

    // supabase에 refreshToken 저장
    console.log("supabase에 저장");
    await supabase
      .from("users")
      .update({ refresh_token: refreshToken })
      .eq("id", userId);

    // JWT 토큰 쿠키에 저장
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      sameSite: "strict",
      // secure: true, // HTTPS 환경에서 권장
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      // secure: true,
    });

    // 프론트엔드로 리다이렉트 TODO: 해당 경로 어떻게 처리할지 고민해보기!
    console.log("리다이렉트");
    res.redirect(`${process.env.API_BASE_URL}`);
  } catch (err) {
    res.status(500).json({ message: "카카오 로그인 실패" });
  }
};

/** 로그아웃
 * /logout
 */

export const logout = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    try {
      const decoded = jwt.verify(
        refreshToken,
        process.env.REFRESH_SECRET!
      ) as jwt.JwtPayload;
      const userId = decoded.userId;

      if (userId) {
        await supabase
          .from("users")
          .update({ refresh_token: null })
          .eq("id", userId);
      }
    } catch (error) {
      console.log("Invalid or expired refresh token:", error);
    }
  }

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
};
