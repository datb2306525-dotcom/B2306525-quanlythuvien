<script setup>
import { computed, ref, watch } from 'vue';
import { api } from '../api';
import { useLibraryContext } from '../composables/useLibrary';

const { user, navigate } = useLibraryContext();
const notifications = ref([]);
const error = ref('');
const unread = computed(() => notifications.value.filter((item) => !item.readAt).length);
const labels = {
  loanApproved: { text: 'Phiếu mượn của bạn đã được duyệt.', page: 'loans' },
  loanRejected: { text: 'Phiếu mượn của bạn đã bị từ chối.', page: 'loans' },
  bookRequestResponse: { text: 'Yêu cầu bổ sung sách có phản hồi.', page: 'requests' },
  reportResponse: { text: 'Báo cáo sách có phản hồi.', page: 'loans' },
};

watch(
  () => user.value?.id,
  (id, _previous, onCleanup) => {
    notifications.value = [];
    error.value = '';
    if (!id) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading) return;
      loading = true;
      try {
        const current = await api('/notifications', { signal: controller.signal });
        if (!controller.signal.aborted) {
          const readTimes = new Map(notifications.value.map(({ _id, readAt }) => [_id, readAt]));
          notifications.value = current.map((item) => ({
            ...item,
            readAt: item.readAt || readTimes.get(item._id),
          }));
          error.value = '';
        }
      } catch {
        if (!controller.signal.aborted) error.value = 'Không tải được thông báo.';
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = setInterval(refresh, 30000);
    onCleanup(() => {
      clearInterval(timer);
      controller.abort();
    });
  },
  { immediate: true },
);

async function open(item, details) {
  const account = user.value?.id;
  try {
    if (!item.readAt) {
      await api('/notifications/' + item._id, { method: 'PATCH', body: {} });
      if (user.value?.id !== account) return;
      const current = notifications.value.find(({ _id }) => _id === item._id);
      if (current) current.readAt = new Date().toISOString();
    }
    error.value = '';
    details.open = false;
    navigate(labels[item.kind].page);
  } catch {
    if (user.value?.id === account) error.value = 'Không đánh dấu được thông báo đã đọc.';
  }
}
</script>

<template>
  <details
    ref="inbox"
    class="notification-inbox"
  >
    <summary class="btn btn-outline-secondary">
      Thông báo
      <span
        v-if="unread"
        aria-label="chưa đọc"
        >({{ unread }})</span
      >
    </summary>
    <div class="notification-list">
      <p
        v-if="error"
        role="status"
      >
        {{ error }}
      </p>
      <p v-else-if="!notifications.length">Chưa có thông báo.</p>
      <ul
        v-if="notifications.length"
        class="list-unstyled mb-0"
      >
        <li
          v-for="item in notifications"
          :key="item._id"
        >
          <button
            class="btn text-start w-100"
            :class="{ 'fw-bold': !item.readAt }"
            @click="open(item, $refs.inbox)"
          >
            {{ labels[item.kind].text }}
            <time
              class="d-block small text-muted"
              :datetime="item.createdAt"
            >
              {{ new Date(item.createdAt).toLocaleString('vi-VN') }}
            </time>
          </button>
        </li>
      </ul>
    </div>
  </details>
</template>

<style scoped>
.notification-inbox {
  position: relative;
}
.notification-list {
  position: absolute;
  right: 0;
  z-index: 20;
  width: min(19rem, 75vw);
  max-height: 22rem;
  overflow: auto;
  padding: 0.5rem;
  background: white;
  border: 1px solid #d7dee7;
  border-radius: 0.5rem;
  box-shadow: 0 0.5rem 1.5rem #142c4826;
}
</style>
