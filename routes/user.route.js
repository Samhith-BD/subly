import { Router } from "express"; 
import { getUser, getUsers } from "../controllers/user.controllers.js";
import autho from '../middleware/auth.middleware.js'

const userRouter = Router();

userRouter.get("/", autho, getUsers);

userRouter.get("/:id", autho, getUser);

userRouter.post("/", (req, res) => res.send({title: "Create new user"}));

userRouter.put("/:id", (req, res) => res.send({title: "Update user"}));

userRouter.delete("/:id", (req, res) => res.send({title: "DELETE user"}));

export default userRouter;