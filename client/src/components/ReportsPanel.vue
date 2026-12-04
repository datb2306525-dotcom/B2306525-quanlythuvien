<script setup>
import { computed, ref } from 'vue';
import { useLibraryContext } from '../composables/useLibrary';

const { reports, user, isStaff, busy, norm, updateReport } = useLibraryContext();
const search = ref('');
const status = ref('');
const dateField = ref('report');
const fromDate = ref('');
const toDate = ref('');
const drafts = ref({});
const labels = { Moi: 'Mới tiếp nhận', DangXuLy: 'Đang xử lý', DaXuLy: 'Đã xử lý' };
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const displayDate = (value) => (value ? dateFormat.format(new Date(value)) : '—');
const invalidRange = computed(
  () => fromDate.value && toDate.value && fromDate.value > toDate.value,
);
const visible = computed(() => {
  const title = norm(search.value.trim());
  const start = fromDate.value ? Date.parse(fromDate.value + 'T00:00:00+07:00') : -Infinity;
  const end = toDate.value ? Date.parse(toDate.value + 'T23:59:59.999+07:00') : Infinity;
  const inRange = (value) => {
    const time = Date.parse(value);
    return start <= time && time <= end;
  };
  return reports.value.filter((report) => {
    if (status.value && report.TrangThai !== status.value) return false;
    if (!isStaff.value) return true;
    if (invalidRange.value || !norm(report.MaSach?.TenSach).includes(title)) return false;
    if (!fromDate.value && !toDate.value) return true;
    if (dateField.value === 'reply') return report.PhanHois.some(({ NgayGui }) => inRange(NgayGui));
    return inRange(report.createdAt);
  });
});

function startReview(report) {
  return updateReport(report._id, 'PATCH', { status: 'DangXuLy' }, 'Đã tiếp nhận báo cáo.');
}

async function sendReply(report) {
  const content = drafts.value[report._id]?.trim();
  if (!content || busy.value) return;
  const sent = await updateReport(report._id + '/replies', 'POST', { content }, 'Đã gửi phản hồi.');
  if (sent) delete drafts.value[report._id];
}

function canRecall(reply) {
  return (
    !reply.NgayThuHoi && (user.value.role === 'Admin' || reply.NhanVien?._id === user.value.id)
  );
}

function recallReply(report, reply) {
  if (!window.confirm('Thu hồi phản hồi này? Độc giả sẽ không còn thấy nội dung.')) return;
  return updateReport(
    report._id + '/replies/' + reply._id + '/recall',
    'PATCH',
    {},
    'Đã thu hồi phản hồi.',
  );
}
</script>

<template>
  <section class="panel mt-4">
    <h3>Báo cáo & phản hồi về sách</h3>
    <div class="row g-2 align-items-end mb-3">
      <label
        v-if="isStaff"
        class="col-md-6 col-xl-4"
      >
        Tên sách
        <input
          v-model="search"
          class="form-control"
          type="search"
          placeholder="Nhập tên sách"
        />
      </label>
      <label class="col-md-6 col-xl-2">
        Trạng thái
        <select
          v-model="status"
          class="form-select"
        >
          <option value="">Tất cả</option>
          <option
            v-for="(label, key) in labels"
            :key="key"
            :value="key"
          >
            {{ label }}
          </option>
        </select>
      </label>
      <template v-if="isStaff">
        <label class="col-sm-4 col-xl-2">
          Lọc theo
          <select
            v-model="dateField"
            class="form-select"
          >
            <option value="report">Ngày gửi báo cáo</option>
            <option value="reply">Ngày gửi phản hồi</option>
          </select>
        </label>
        <label class="col-sm-4 col-xl-2">
          Từ ngày
          <input
            v-model="fromDate"
            class="form-control"
            type="date"
          />
        </label>
        <label class="col-sm-4 col-xl-2">
          Đến ngày
          <input
            v-model="toDate"
            class="form-control"
            type="date"
          />
        </label>
      </template>
    </div>
    <p
      v-if="isStaff && invalidRange"
      class="text-danger"
      role="alert"
    >
      Ngày kết thúc phải từ ngày bắt đầu trở đi.
    </p>
    <p
      v-else-if="!visible.length"
      class="muted"
    >
      Không có báo cáo phù hợp.
    </p>
    <article
      v-for="report in visible"
      :key="report._id"
      class="border rounded p-3 mb-3"
    >
      <div class="d-flex flex-wrap align-items-start justify-content-between gap-2">
        <h4 class="mb-0">{{ report.MaSach?.TenSach || 'Sách không còn tồn tại' }}</h4>
        <span class="status-pill">{{ labels[report.TrangThai] }}</span>
      </div>
      <small class="muted">
        {{ displayDate(report.createdAt) }} · {{ report.MaDocGia?.HoLot }}
        {{ report.MaDocGia?.Ten }}
      </small>
      <p class="report-text mt-2">{{ report.NoiDung }}</p>

      <ul
        v-if="report.PhanHois.length"
        class="list-unstyled mb-3"
      >
        <li
          v-for="reply in report.PhanHois"
          :key="reply._id"
          class="border-start ps-3 my-2"
        >
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <small class="muted">
              {{ reply.NhanVien?.HoTenNV || 'Thư viện' }} · {{ displayDate(reply.NgayGui) }}
            </small>
            <button
              v-if="isStaff && canRecall(reply)"
              class="btn btn-sm btn-outline-danger"
              type="button"
              :disabled="busy"
              @click="recallReply(report, reply)"
            >
              Thu hồi
            </button>
          </div>
          <p
            v-if="reply.NgayThuHoi"
            class="muted mb-0"
          >
            Đã thu hồi lúc {{ displayDate(reply.NgayThuHoi) }}.
          </p>
          <p
            v-else
            class="report-text mb-0"
          >
            {{ reply.NoiDung }}
          </p>
        </li>
      </ul>

      <template v-if="isStaff">
        <button
          v-if="report.TrangThai === 'Moi'"
          class="btn btn-sm btn-outline-secondary mb-2"
          type="button"
          :disabled="busy"
          @click="startReview(report)"
        >
          Bắt đầu xử lý
        </button>
        <form @submit.prevent="sendReply(report)">
          <label class="d-block">
            {{ report.PhanHois.length ? 'Phản hồi bổ sung' : 'Trả lời độc giả' }}
            <textarea
              v-model="drafts[report._id]"
              class="form-control"
              maxlength="2000"
              rows="3"
              required
              :disabled="busy"
            ></textarea>
          </label>
          <button
            class="btn btn-navy mt-2"
            :disabled="busy || !drafts[report._id]?.trim()"
          >
            {{ report.PhanHois.length ? 'Gửi thêm phản hồi' : 'Gửi phản hồi' }}
          </button>
        </form>
      </template>
    </article>
  </section>
</template>
