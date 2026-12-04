import mongoose from 'mongoose';
import { BaoCaoSach, NhanVien, Sach } from '../models/index.js';
import { notifyReader } from './notificationController.js';

export async function create(req, res) {
  const { bookId, content } = req.body;
  if (typeof content !== 'string' || !content.trim() || content.length > 2000)
    return res.status(400).json({ message: 'Nội dung cần từ 1 đến 2.000 ký tự.' });
  if (
    typeof bookId !== 'string' ||
    !mongoose.isObjectIdOrHexString(bookId) ||
    !(await Sach.exists({ _id: bookId }))
  )
    return res.status(404).json({ message: 'Sách không tồn tại.' });
  const report = await BaoCaoSach.create({
    MaSach: bookId,
    MaDocGia: req.user.id,
    NoiDung: content.trim(),
  });
  res.status(201).json(report);
}

const historyPrefix = '\u0000report-replies:v1\n';

function readReplies(report) {
  if (!report.PhanHoi) return [];
  if (report.PhanHoi.startsWith(historyPrefix)) {
    try {
      const replies = JSON.parse(report.PhanHoi.slice(historyPrefix.length));
      if (
        Array.isArray(replies) &&
        replies.length &&
        replies.every(
          (reply) =>
            reply &&
            mongoose.isObjectIdOrHexString(reply._id) &&
            (reply.NhanVien === null || mongoose.isObjectIdOrHexString(reply.NhanVien)) &&
            typeof reply.NoiDung === 'string' &&
            Number.isFinite(Date.parse(reply.NgayGui)) &&
            (reply.NgayThuHoi === null || Number.isFinite(Date.parse(reply.NgayThuHoi))),
        )
      )
        return replies;
    } catch {
      // Legacy text may contain the same prefix.
    }
  }
  return [
    {
      _id: String(report._id),
      NoiDung: report.PhanHoi,
      NhanVien: report.NhanVien ? String(report.NhanVien) : null,
      NgayGui: report.updatedAt || report.createdAt || report._id.getTimestamp(),
      NgayThuHoi: null,
    },
  ];
}

function writeReplies(report, replies, session, latestAuthor = report.NhanVien) {
  // Each incoming reply is validated separately. PhanHoi remains the existing BSON string.
  return BaoCaoSach.updateOne(
    { _id: report._id },
    {
      $set: {
        PhanHoi: historyPrefix + JSON.stringify(replies),
        TrangThai: 'DaXuLy',
        NhanVien: latestAuthor,
      },
    },
    { session },
  );
}

export async function list(req, res) {
  const reader = req.user.role === 'Reader';
  const reports = await BaoCaoSach.find(reader ? { MaDocGia: req.user.id } : {})
    .select('MaSach MaDocGia NoiDung TrangThai PhanHoi NhanVien createdAt updatedAt')
    .populate('MaSach', 'MaSach TenSach')
    .populate('MaDocGia', 'HoLot Ten')
    .sort({ createdAt: -1 })
    .lean();
  const histories = reports.map(readReplies);
  const authors = new Map();
  if (!reader) {
    const ids = [
      ...new Set(histories.flatMap((replies) => replies.map((reply) => reply.NhanVien))),
    ].filter(Boolean);
    if (ids.length) {
      const staff = await NhanVien.find({ _id: { $in: ids } })
        .select('HoTenNV')
        .lean();
      for (const author of staff) authors.set(String(author._id), author);
    }
  }
  res.json(
    reports.map((report, index) => {
      const replies = histories[index];
      return {
        _id: report._id,
        MaSach: report.MaSach,
        MaDocGia: report.MaDocGia,
        NoiDung: report.NoiDung,
        TrangThai: replies.length ? 'DaXuLy' : report.TrangThai,
        createdAt: report.createdAt,
        PhanHois: replies.map((reply) => ({
          _id: reply._id,
          NgayGui: reply.NgayGui,
          NgayThuHoi: reply.NgayThuHoi,
          ...(!reply.NgayThuHoi ? { NoiDung: reply.NoiDung } : {}),
          ...(!reader ? { NhanVien: authors.get(reply.NhanVien) ?? null } : {}),
        })),
      };
    }),
  );
}

export async function startReview(req, res) {
  if (req.body.status !== 'DangXuLy' || Object.keys(req.body).length !== 1)
    return res.status(400).json({ message: 'Thao tác này chỉ dùng để bắt đầu xử lý báo cáo.' });
  const result = await BaoCaoSach.updateOne(
    { _id: req.params.id, TrangThai: 'Moi', PhanHoi: { $in: [null, ''] } },
    { $set: { TrangThai: 'DangXuLy', NhanVien: req.user.id } },
  );
  if (result.matchedCount) return res.sendStatus(204);
  if (!(await BaoCaoSach.exists({ _id: req.params.id })))
    return res.status(404).json({ message: 'Không tìm thấy báo cáo.' });
  res.status(409).json({ message: 'Báo cáo đã được tiếp nhận hoặc xử lý.' });
}

export async function reply(req, res) {
  const { content } = req.body;
  if (
    Object.keys(req.body).length !== 1 ||
    typeof content !== 'string' ||
    !content.trim() ||
    content.length > 2000
  )
    return res.status(400).json({ message: 'Nội dung trả lời cần từ 1 đến 2.000 ký tự.' });
  const sent = await mongoose.connection.transaction(async (session) => {
    const report = await BaoCaoSach.findById(req.params.id).session(session).lean();
    if (!report) return false;
    const replies = readReplies(report);
    replies.push({
      _id: new mongoose.Types.ObjectId().toString(),
      NoiDung: content.trim(),
      NhanVien: req.user.id,
      NgayGui: new Date(),
      NgayThuHoi: null,
    });
    await writeReplies(report, replies, session, req.user.id);
    await notifyReader(report.MaDocGia, 'reportResponse', session);
    return true;
  });
  if (!sent) return res.status(404).json({ message: 'Không tìm thấy báo cáo.' });
  res.status(201).json({ TrangThai: 'DaXuLy' });
}

export async function recall(req, res) {
  const { id, replyId } = req.params;
  if (!mongoose.isObjectIdOrHexString(replyId) || Object.keys(req.body).length)
    return res.status(400).json({ message: 'Yêu cầu thu hồi phản hồi không hợp lệ.' });
  const status = await mongoose.connection.transaction(async (session) => {
    const report = await BaoCaoSach.findById(id).session(session).lean();
    if (!report) return 404;
    const replies = readReplies(report);
    const reply = replies.find(({ _id }) => _id === replyId.toLowerCase());
    if (!reply) return 404;
    if (req.user.role !== 'Admin' && reply.NhanVien !== req.user.id) return 403;
    if (!reply.NgayThuHoi) {
      reply.NgayThuHoi = new Date();
      reply.NguoiThuHoi = req.user.id;
      await writeReplies(report, replies, session);
    }
    return 204;
  });
  if (status === 404) return res.status(status).json({ message: 'Không tìm thấy phản hồi.' });
  if (status === 403)
    return res.status(status).json({ message: 'Bạn chỉ có thể thu hồi phản hồi do mình gửi.' });
  res.sendStatus(204);
}
