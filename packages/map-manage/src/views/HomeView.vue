<script setup lang="ts">
import HeaderView from '~/views/HeaderView.vue'
</script>

<template>
  <el-container class="home-contanier">
      <el-header>
       <header-view></header-view>
      </el-header>

      <el-main>
        <router-view></router-view>
      </el-main>
  </el-container>
</template>

<style scoped>
.home-contanier {
 height: 100vh;
 border: 1px solid #eee;
}

.el-header {
  line-height: 40px;
  align-items: center;
  display: flex;
  border-bottom: 1px solid var(--el-border-color-base);
}

.el-main {
  padding: 0;
  margin: 0;
}
</style>