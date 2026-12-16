<template>
  <AuthLayout seasonal>
        <LoginHeader :t="t" />

        <LoginForm
          :form="form"
          :loading="loading"
          :error="error"
          :t="t"
          @submit="handleLogin"
          @update:form="(val) => Object.assign(form, val)"
        />

        <LoginFooter :t="t" />

  </AuthLayout>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useLoginState } from "./composable/manager-state/useLoginState";
import { useLoginHandle } from "./composable/manager-handle/useLoginHandle";
import { useLoginMount } from "./composable/manager-mount/useLoginMount";
import AuthLayout from "../../components/auth/AuthLayout.vue";


import LoginHeader from "./component/LoginHeader.vue";
import LoginForm from "./component/LoginForm.vue";
import LoginFooter from "./component/LoginFooter.vue";

const { t } = useI18n();
const { form, loading, error, setLoading, setError } = useLoginState();
const { handleLogin } = useLoginHandle(form, setLoading, setError);

useLoginMount(form);
</script>
