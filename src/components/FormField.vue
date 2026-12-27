<template>
  <div class="mb-3">
    <label :for="id" class="form-label">{{ label }}</label>
    <select
      v-if="options"
      :id="id"
      class="form-select"
      :class="{ 'is-invalid': errors }"
      :value="modelValue"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option v-for="option in options" :key="option.value" :value="option.value">{{ option.text }}</option>
    </select>
    <input
      v-else
      :id="id"
      class="form-control"
      :class="{ 'is-invalid': errors }"
      :type="type"
      :value="modelValue"
      v-bind="$attrs"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <div v-if="errors" class="invalid-feedback">{{ errors[0] }}</div>
  </div>
</template>

<script>
export default {
  name: 'FormField',
  inheritAttrs: false,
  props: {
    id: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, default: 'text' },
    modelValue: { type: String, default: '' },
    options: { type: Array, default: null },
    errors: { type: Array, default: null }
  },
  emits: ['update:modelValue']
}
</script>