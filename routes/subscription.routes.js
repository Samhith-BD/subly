import { Router } from "express";
import autho from "../middleware/auth.middleware.js";
import {
    createSubscription,
    getUserSubscriptions,
    idSubscriptions,
    updateSubscription,
    deleteSubscription,
} from "../controllers/subscrption.controllers.js";

const subscriptionRouter = Router();

subscriptionRouter.get('/', autho, getUserSubscriptions);
subscriptionRouter.post('/', autho, createSubscription);
subscriptionRouter.get('/:id', autho, idSubscriptions);
subscriptionRouter.put('/:id', autho, updateSubscription);
subscriptionRouter.delete('/:id', autho, deleteSubscription);

export default subscriptionRouter;
