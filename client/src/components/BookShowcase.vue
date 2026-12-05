<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

const props = defineProps({
  books: { type: Array, required: true },
  loading: Boolean,
});
const emit = defineEmits(['detail']);
const slides = computed(() => props.books.slice(0, 5));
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
    <div class="container-wide showcase-layout">
      <div class="showcase-stage">
        <Transition name="book-slide">
          <article
            v-if="active"
            :key="active._id"
            class="showcase-slide"
          >
            <div class="showcase-copy">
              <p class="showcase-label">{{ active.NguonGocTacGia }}</p>
              <h1>{{ active.TenSach }}</h1>
              <p
                v-if="active.MoTa"
                class="showcase-description"
              >
                {{ active.MoTa }}
              </p>
              <button
                type="button"
                class="btn showcase-detail"
                @click="emit('detail', active)"
              >
                Xem chi tiết
                <i
                  class="bi bi-arrow-up-right"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
            <div
              class="showcase-art"
              aria-hidden="true"
            >
              <img
                v-if="active.AnhBia && failedCovers.get(active._id) !== active.AnhBia"
                :src="active.AnhBia"
                alt=""
                @error="failedCovers.set(active._id, active.AnhBia)"
              />
              <div
                v-else
                class="showcase-cover"
                :style="{ backgroundColor: active.MauBia }"
              >
                <span>{{ active.NguonGocTacGia }}</span>
                <strong>{{ active.TenSach }}</strong>
              </div>
            </div>
          </article>
          <article
            v-else
            key="empty"
            class="showcase-slide"
          >
            <div class="showcase-copy">
              <h1>Khám phá kho sách</h1>
              <p>{{ loading ? 'Đang tải sách…' : 'Tìm sách theo tên, tác giả hoặc thể loại.' }}</p>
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
          v-for="(book, position) in slides"
          :key="book._id"
          type="button"
          class="showcase-dot"
          :aria-label="'Giới thiệu ' + book.TenSach"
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
  background: #f8ebce url('../assets/athena-botanical-banner.jpg') center / cover no-repeat;
}
.showcase-layout {
  padding-top: clamp(30px, 4vw, 62px);
  padding-bottom: 49px;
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
  min-height: clamp(300px, 24vw, 430px);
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
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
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
  .book-showcase {
    background-image:
      linear-gradient(#fff3db73, #fff3db73), url('../assets/athena-botanical-banner.jpg');
  }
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
    min-height: 250px;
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
