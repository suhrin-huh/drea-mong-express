import type { Request, Response } from "express";
import axios from "axios";

/**
 * /kakao/login
 * 카카오 로그인 시작 (사용자를 카카오 로그인 페이지로 리다이렉트)
 */
export const kakaoLogin = (req: Request, res: Response) => {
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

    const { access_token, refresh_token } = tokenResponse.data;

    // 사용자 정보 요청
    const userResponse = await axios.get("https://kapi.kakao.com/v2/user/me", {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    const kakaoUser = userResponse.data;

    // 👉 여기서 DB 저장 또는 JWT 발급 가능
    console.log("카카오 사용자 정보:", kakaoUser);

    // accessToken, refreshToken을 쿠키에 저장
    res.cookie("accessToken", access_token, {
      httpOnly: true,
      sameSite: "strict",
      // secure: true, // HTTPS 환경에서 권장
    });
    res.cookie("refreshToken", refresh_token, {
      httpOnly: true,
      sameSite: "strict",
      // secure: true,
    });

    // 프론트엔드로 리다이렉트 TODO: 해당 경로 어떻게 처리할지 고민해보기!
    res.redirect(
      `${process.env.API_BASE_URL}/login?user=${encodeURIComponent(JSON.stringify(kakaoUser))}`
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "카카오 로그인 실패" });
  }
};

/**
 * /kakao/logout
 * 카카오 로그아웃
 */
export const kakaoLogout = async (req: Request, res: Response) => {
  try {
    const accessToken = req.cookies?.accessToken;

    if (!accessToken) {
      return res.status(400).json({ message: "Access Token이 필요합니다." });
    }

    // 카카오 로그아웃 요청
    const response = await axios.post(
      "https://kapi.kakao.com/v1/user/logout",
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-type": "application/x-www-form-urlencoded;charset=utf-8",
        },
      }
    );

    // 서버 쿠키 제거
    res.clearCookie("accessToken", {
      httpOnly: true,
      sameSite: "strict",
    });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: "strict",
    });

    return res.json({
      message: "카카오 로그아웃 성공",
      data: response.data,
    });
  } catch (error: any) {
    console.error(
      "카카오 로그아웃 실패:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      message: "카카오 로그아웃 실패",
      error: error.response?.data || error.message,
    });
  }
};
