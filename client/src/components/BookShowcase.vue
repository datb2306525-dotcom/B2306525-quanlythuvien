<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

const props = defineProps({
  books: { type: Array, required: true },
});
const emit = defineEmits(['detail', 'browse']);
const campaigns = [
  {
    key: 'literature',
    title: 'Tuyển chọn sách văn học',
    description: 'Khám phá tiểu thuyết, truyện ngắn và những tác phẩm văn học trong thư viện.',
    action: 'Xem sách văn học',
    category: 'Văn học',
  },
  {
    key: 'book-day',
    title: 'Ngày hội sách Việt',
    description: 'Tri thức kết nối cộng đồng. Tìm một cuốn sách hay để đọc và chia sẻ.',
    action: 'Khám phá kho sách',
  },
  {
    key: 'borrowing',
    title: 'Đăng ký mượn sách trực tuyến',
    description: 'Chọn sách và đăng ký trước. Bạn có thể chọn thời hạn mượn tối đa 14 ngày.',
    action: 'Chọn sách để mượn',
  },
];
const slides = computed(() =>
  campaigns.flatMap((campaign, position) => {
    const book = props.books[position];
    return book ? [campaign, { key: book._id, title: book.TenSach, book }] : [campaign];
  }),
);
const index = ref(0);
const paused = ref(false);
const hovered = ref(false);
const focused = ref(false);
const reducedMotion = ref(false);
const failedCovers = ref(new Map());
const active = computed(() => slides.value[index.value] ?? slides.value[0]);

function select(position) {
  index.value = (position + slides.value.length) % slides.value.length;
}

function updateFocus(event) {
  focused.value = event.currentTarget.contains(event.relatedTarget);
}

let motionPreference;
function updateMotion() {
  reducedMotion.value = motionPreference.matches;
}
onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  updateMotion();
  motionPreference.addEventListener('change', updateMotion);
});
onUnmounted(() => motionPreference?.removeEventListener('change', updateMotion));

watch([slides, index, paused, hovered, focused, reducedMotion], (_, __, onCleanup) => {
  if (
    slides.value.length < 2 ||
    paused.value ||
    hovered.value ||
    focused.value ||
    reducedMotion.value
  )
    return;
  const timer = window.setTimeout(() => select(index.value + 1), 6500);
  onCleanup(() => window.clearTimeout(timer));
});
watch(slides, () => {
  if (index.value >= slides.value.length) index.value = 0;
});
</script>

<template>
  <section
    class="book-showcase"
    aria-label="Sách nổi bật"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
    @focusin="focused = true"
    @focusout="updateFocus"
    @keydown.left.prevent="slides.length > 1 && select(index - 1)"
    @keydown.right.prevent="slides.length > 1 && select(index + 1)"
  >
    <div class="showcase-layout">
      <div class="showcase-stage">
        <Transition name="book-slide">
          <article
            :key="active.key"
            class="showcase-slide"
            :class="active.book ? 'showcase-book' : ['showcase-campaign', 'campaign-' + active.key]"
          >
            <div class="showcase-copy">
              <p
                v-if="active.book"
                class="showcase-label"
              >
                {{ active.book.NguonGocTacGia }}
              </p>
              <h1>{{ active.title }}</h1>
              <p
                v-if="active.book?.MoTa || active.description"
                class="showcase-description"
              >
                {{ active.book?.MoTa || active.description }}
              </p>
              <button
                v-if="active.book"
                type="button"
                class="btn showcase-detail"
                @click="emit('detail', active.book)"
              >
                Xem chi tiết
                <i
                  class="bi bi-arrow-up-right"
                  aria-hidden="true"
                ></i>
              </button>
              <button
                v-else
                type="button"
                class="btn showcase-detail"
                @click="emit('browse', active.category)"
              >
                {{ active.action }}
                <i
                  class="bi bi-arrow-right"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
            <div
              v-if="active.book"
              class="showcase-art"
              aria-hidden="true"
            >
              <img
                v-if="
                  active.book.AnhBia && failedCovers.get(active.book._id) !== active.book.AnhBia
                "
                :src="active.book.AnhBia"
                alt=""
                @error="failedCovers.set(active.book._id, active.book.AnhBia)"
              />
              <div
                v-else
                class="showcase-cover"
                :style="{ backgroundColor: active.book.MauBia }"
              >
                <span>{{ active.book.NguonGocTacGia }}</span>
                <strong>{{ active.title }}</strong>
              </div>
            </div>
            <div
              v-else-if="active.key === 'borrowing'"
              class="showcase-art"
              aria-hidden="true"
            >
              <i class="bi bi-journal-bookmark borrowing-art"></i>
            </div>
          </article>
        </Transition>
      </div>
      <div
        v-if="slides.length > 1"
        class="showcase-controls"
      >
        <button
          type="button"
          aria-label="Sách trước"
          @click="select(index - 1)"
        >
          <i
            class="bi bi-chevron-left"
            aria-hidden="true"
          ></i>
        </button>
        <button
          v-for="(slide, position) in slides"
          :key="slide.key"
          type="button"
          class="showcase-dot"
          :aria-label="slide.title"
          :aria-current="position === index ? 'true' : undefined"
          @click="select(position)"
        >
          <span></span>
        </button>
        <button
          type="button"
          aria-label="Sách tiếp theo"
          @click="select(index + 1)"
        >
          <i
            class="bi bi-chevron-right"
            aria-hidden="true"
          ></i>
        </button>
        <button
          v-if="!reducedMotion"
          type="button"
          :aria-label="paused ? 'Bật tự chuyển slide' : 'Tạm dừng tự chuyển slide'"
          @click="paused = !paused"
        >
          <i
            :class="paused ? 'bi bi-play-fill' : 'bi bi-pause-fill'"
            aria-hidden="true"
          ></i>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.book-showcase {
  position: relative;
  color: #352c22;
  overflow: hidden;
  background: #f8ebce;
}
.showcase-layout {
  position: relative;
}
.showcase-stage {
  display: grid;
}
.showcase-slide {
  grid-area: 1 / 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 34%) minmax(0, 46%) 1fr;
  align-items: center;
  gap: 32px;
  min-height: clamp(380px, 29vw, 520px);
  padding: 36px max(5vw, 20px) 88px;
  background-position: center;
  background-size: cover;
}
.showcase-book {
  background-image: url('../assets/athena-botanical-banner.jpg');
}
.showcase-campaign {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
.campaign-literature {
  background-color: #ffe384;
  background-image: url('../assets/athena-literature-banner.jpg');
}
.campaign-literature .showcase-copy h1 {
  color: #922819;
}
.campaign-book-day {
  background-color: #fff8ed;
  background-image: url('../assets/athena-book-day-banner.jpg');
}
.campaign-book-day .showcase-copy h1 {
  color: #134b84;
}
.campaign-borrowing {
  background:
    radial-gradient(ellipse at 25% 54%, #f2bd69 0%, #f8e0ac 29%, transparent 59%), #fff3d9;
}
.borrowing-art {
  color: #873524;
  font-size: clamp(90px, 15vw, 200px);
}
.showcase-copy {
  grid-column: 2;
  grid-row: 1;
  text-align: center;
}
.showcase-label {
  color: #873524;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  margin-bottom: 10px;
}
.showcase-copy h1 {
  color: #14584e;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(32px, 4vw, 68px);
  font-weight: 700;
  line-height: 1.1;
  overflow-wrap: anywhere;
}
.showcase-description {
  max-width: 52ch;
  margin: 14px auto 20px;
  color: #4d3e2f;
  line-height: 1.65;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
}
.showcase-detail {
  color: #fffaf0;
  background: #873524;
  border-radius: 24px;
  padding: 10px 19px;
}
.showcase-detail:hover,
.showcase-detail:focus-visible {
  color: #fffaf0;
  background: #682719;
}
.showcase-art {
  grid-column: 1;
  grid-row: 1;
  display: grid;
  place-items: center;
}
.showcase-art img,
.showcase-cover {
  height: clamp(175px, 19vw, 328px);
  transform: rotate(-7deg);
  max-width: 100%;
  border-radius: 4px 9px 9px 4px;
  box-shadow: 12px 16px 28px #5b3a2459;
}
.showcase-art img {
  object-fit: contain;
}
.showcase-cover {
  aspect-ratio: 2 / 3;
  background: #344e63;
  color: #fff9eb;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 22px 16px;
  overflow: hidden;
  overflow-wrap: anywhere;
  box-shadow:
    inset 6px 0 #0003,
    12px 16px 28px #5b3a2459;
}
.showcase-cover strong {
  font-size: 20px;
}
.showcase-controls {
  position: absolute;
  z-index: 1;
  left: 50%;
  bottom: 36px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 30px;
  background: #fff8e8f0;
}
.showcase-controls button {
  display: grid;
  place-items: center;
  min-width: 34px;
  height: 34px;
  color: #643324;
  border-radius: 50%;
  border: 1px solid #905d4580;
  background: transparent;
}
.showcase-controls .showcase-dot {
  min-width: 26px;
  border-color: transparent;
}
.showcase-dot span {
  width: 8px;
  height: 8px;
  border: 1px solid #873524;
  border-radius: 50%;
}
.showcase-dot[aria-current] span {
  background: #873524;
}
.showcase-controls button:hover {
  background: #a66a3526;
}
.book-slide-enter-active,
.book-slide-leave-active {
  transition:
    opacity 260ms ease,
    transform 260ms ease;
}
.book-slide-leave-active {
  pointer-events: none;
}
.book-slide-enter-from {
  opacity: 0;
  transform: translateX(16px);
}
.book-slide-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
@media (max-width: 760px) {
  .showcase-copy h1 {
    font-size: clamp(26px, 6vw, 40px);
  }
  .showcase-description {
    font-size: 13px;
    -webkit-line-clamp: 2;
  }
  .showcase-slide {
    grid-template-columns: minmax(0, 30%) minmax(0, 1fr);
    gap: 12px;
    min-height: 345px;
    padding: 25px 16px 88px;
  }
  .showcase-book {
    background-image:
      linear-gradient(#fff3db90, #fff3db90), url('../assets/athena-botanical-banner.jpg');
  }
  .showcase-campaign {
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
  }
  .showcase-campaign .showcase-copy {
    grid-column: 1;
    padding: 13px;
    border-radius: 16px;
    background: #fff8e8e8;
  }
  .campaign-borrowing .showcase-art {
    display: none;
  }
  .showcase-art img,
  .showcase-cover {
    height: clamp(95px, 28vw, 165px);
    max-height: 165px;
  }
  .showcase-cover {
    padding: 10px 8px;
    font-size: 10px;
  }
  .showcase-cover strong {
    font-size: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .book-slide-enter-active,
  .book-slide-leave-active {
    transition: none;
  }
}
</style>
