import { Notification } from '../models/index.js';

export async function notifyReader(recipient, kind, session) {
  await new Notification({ recipient, kind }).save({ session });
}

export async function list(req, res) {
  const notifications = await Notification.find({ recipient: req.user.id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(50)
    .select('kind createdAt readAt')
    .lean();
  res.json(notifications);
}

export async function markRead(req, res) {
  const filter = { _id: req.params.id, recipient: req.user.id };
  const updated = await Notification.updateOne({ ...filter, readAt: null }, { readAt: new Date() });
  if (!updated.matchedCount && !(await Notification.exists(filter)))
    return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
  res.sendStatus(204);
}
