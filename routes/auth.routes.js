import { Router } from "express";
import { signUp, signIn, signOut, verifyEmail, resendVerificationEmail } from "../controllers/auth.controllers.js";

const authRouter = Router();

authRouter.post('/sign-up', signUp);
authRouter.post('/sign-in', signIn);
authRouter.post('/verify-email', verifyEmail);
authRouter.post('/resend-verification', resendVerificationEmail);
authRouter.post('/sign-out', signOut);

authRouter.post('/test', (req, res) => res.send("Auth route is working"));

export default authRouter;
