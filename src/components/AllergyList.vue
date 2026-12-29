<template>
  <div class="card mb-4">
    <h5 class="card-header">Allergies of {{ member.name }}</h5>
    <div class="card-body">
      <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
      <div v-for="item in items" :key="item.id" class="d-flex justify-content-between border-bottom py-2">
        <span>{{ item.substance }} <span v-if="item.reaction" class="text-muted">({{ item.reaction }})</span></span>
        <button type="button" class="btn btn-sm btn-outline-danger" @click="remove(item)">Delete</button>
      </div>
      <form class="row align-items-end mt-3" @submit.prevent="add">
        <div class="col-md-5"><FormField id="substance" v-model="form.substance" label="Allergic to" placeholder="Penicillin" required /></div>
        <div class="col-md-5"><FormField id="reaction" v-model="form.reaction" label="What happens?" placeholder="Rash" /></div>
        <div class="col-md-2 mb-3"><button type="submit" class="btn btn-primary w-100">Add</button></div>
      </form>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'

export default {
  name: 'AllergyList',
  components: { FormField },
  props: { member: { type: Object, required: true } },
  data() {
    return { items: [], form: { substance: '', reaction: '' }, message: '' }
  },
  computed: {
    path() {
      return `/patient/profiles/${this.member.id}/allergies`
    }
  },
  created() {
    this.run(() => api.get(this.path))
  },
  methods: {
    async run(request) {
      this.message = ''
      try {
        const { data } = await request()
        this.items = data.data
        return true
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
        return false
      }
    },
    async add() {
      if (await this.run(() => api.post(this.path, this.form))) this.form = { substance: '', reaction: '' }
    },
    remove(item) {
      if (window.confirm(`Delete the allergy to ${item.substance}?`)) this.run(() => api.delete(`${this.path}/${item.id}`))
    }
  }
}
</script>