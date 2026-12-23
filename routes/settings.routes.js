import { Router } from 'express';
import autho from '../middleware/auth.middleware.js';
import {
  getSettings,
  updateSettings,
  updateProfile,
  changePassword,
  deleteAccount,
  exportSubscriptions,
} from '../controllers/settings.controllers.js';

const settingsRouter = Router();
settingsRouter.use(autho);

settingsRouter.get('/', getSettings);
settingsRouter.put('/', updateSettings);
settingsRouter.put('/profile', updateProfile);
settingsRouter.put('/password', changePassword);
settingsRouter.delete('/account', deleteAccount);
settingsRouter.get('/export', exportSubscriptions);

export default settingsRouter;
