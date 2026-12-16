<template>
  <AuthLayout seasonal>
        <RegisterHeader :t="t" />

        <RegisterForm
          :form="form"
          :loading="loading"
          :error="error"
          :t="t"
          @submit="handleRegister"
          @update:form="(val) => Object.assign(form, val)"
        />

        <RegisterFooter :t="t" />
  </AuthLayout>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import AuthLayout from "../../components/auth/AuthLayout.vue";
import { useRegisterState } from "./composable/manager-state/useRegisterState";
import { useRegisterHandle } from "./composable/manager-handle/useRegisterHandle";
import { useRegisterMount } from "./composable/manager-mount/useRegisterMount";

import RegisterHeader from "./component/RegisterHeader.vue";
import RegisterForm from "./component/RegisterForm.vue";
import RegisterFooter from "./component/RegisterFooter.vue";

const { t } = useI18n();
const { form, loading, error, setLoading, setError } = useRegisterState();
const { handleRegister } = useRegisterHandle(form, setLoading, setError);

useRegisterMount();
</script>
