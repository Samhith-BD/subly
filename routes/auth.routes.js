import { Router } from "express";

import { signUp, signIn, signOut } from "../controllers/auth.controllers.js"

const authRouter = Router();

authRouter.post('/sign-up', signUp);

authRouter.post('/sign-in', signIn);

authRouter.post('/sign-out', signOut);

authRouter.post('/test', (req, res) => {
    res.send("Auth route is working");
});

export default authRouter;