<script setup>
import { useLibraryContext } from '../composables/useLibrary';
import NotificationInbox from './NotificationInbox.vue';
const { page, user, loans, recommendations, navigate, requestLogout, openAuth } =
  useLibraryContext();
</script>

<template>
  <div class="utility">
    <div class="container-wide">
      <span><i class="bi bi-mortarboard"></i> Không gian tri thức dành cho mọi người</span
      ><span
        ><i class="bi bi-envelope"></i> library@athena.edu.vn <span class="utility-divider">|</span>
        <i class="bi bi-clock"></i> T2 – T7: 07:30 – 20:00</span
      >
    </div>
  </div>
  <header class="main-header">
    <div class="container-wide nav-wrap">
      <a
        href="/"
        class="brand"
        @click.prevent="navigate('home')"
        ><span class="brand-icon"><i class="bi bi-book"></i></span
        ><span>ATHENA<small>LIBRARY & KNOWLEDGE</small></span></a
      >
      <nav aria-label="Điều hướng chính">
        <a
          href="/"
          :class="{ active: page === 'home' }"
          @click.prevent="navigate('home')"
          >Trang chủ</a
        ><a
          href="/catalog"
          :class="{ active: page === 'catalog' }"
          @click.prevent="navigate('catalog')"
          >Khám phá sách</a
        ><a
          href="/recommendations"
          :class="{ active: page === 'recommendations' }"
          @click.prevent="navigate('recommendations')"
          >Dành cho bạn <span class="tiny-new">MỚI</span></a
        ><a
          href="/loans"
          :class="{ active: page === 'loans' }"
          @click.prevent="navigate('loans')"
          >Sách của tôi</a
        >
        <a
          href="/requests"
          :class="{ active: page === 'requests' }"
          @click.prevent="navigate('requests')"
          >Yêu cầu sách</a
        >
      </nav>
      <div class="nav-actions">
        <NotificationInbox v-if="user?.role === 'Reader'" />
        <button
          v-if="!user"
          class="btn btn-navy"
          @click="openAuth"
        >
          Đăng nhập <i class="bi bi-arrow-up-right"></i></button
        ><button
          v-else
          class="profile"
          @click="navigate('account')"
          title="Thông tin tài khoản"
        >
          <span>{{ user.name.charAt(0) }}</span
          >{{ user.name }} <i class="bi bi-person-gear"></i>
        </button>
        <button
          v-if="user"
          type="button"
          class="icon-button"
          @click="requestLogout"
          aria-label="Đăng xuất"
          title="Đăng xuất"
        >
          <i class="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </div>
  </header>
</template>
