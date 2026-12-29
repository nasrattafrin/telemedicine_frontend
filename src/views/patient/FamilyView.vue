<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>

    <div v-if="showForm" class="card mb-4">
      <h5 class="card-header">{{ editing ? 'Edit member' : 'Add member' }}</h5>
      <div class="card-body">
        <form @submit.prevent="save">
          <div class="row">
            <div class="col-md-6">
              <FormField id="name" v-model="form.name" label="Full name" required :errors="fields.name" />
            </div>
            <div v-if="!isSelf" class="col-md-6">
              <FormField id="relation" v-model="form.relation" label="Relation" :options="relations" :errors="fields.relation" />
            </div>
            <div class="col-md-6">
              <FormField
                id="date_of_birth"
                v-model="form.date_of_birth"
                label="Date of birth"
                type="date"
                required
                :errors="fields.date_of_birth"
              />
            </div>
            <div class="col-md-6">
              <FormField id="gender" v-model="form.gender" label="Gender" :options="genders" :errors="fields.gender" />
            </div>
            <div class="col-md-6">
              <FormField
                id="blood_group"
                v-model="form.blood_group"
                label="Blood group"
                :options="bloodGroups"
                :errors="fields.blood_group"
              />
            </div>
          </div>
          <button type="submit" class="btn btn-primary me-2" :disabled="saving">
            {{ saving ? 'Saving...' : 'Save' }}
          </button>
          <button type="button" class="btn btn-outline-secondary" @click="closeForm">Cancel</button>
        </form>
      </div>
    </div>
    <AllergyList v-if="allergyMember" :key="allergyMember.id" :member="allergyMember" />

    <div class="card">
      <div class="card-header d-flex justify-content-between align-items-center">
        <h5 class="mb-0">Family Members</h5>
        <button type="button" class="btn btn-primary" @click="openForm(null)">
          <i class="bx bx-plus me-1"></i> Add member
        </button>
      </div>

      <div v-if="loading" class="card-body">Loading...</div>
      <div v-else class="table-responsive text-nowrap">
        <table class="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Relation</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Blood group</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody class="table-border-bottom-0">
            <tr v-for="member in members" :key="member.id">
              <td class="fw-semibold">{{ member.name }}</td>
              <td class="text-capitalize">{{ member.relation }}</td>
              <td>{{ ageOf(member.date_of_birth) }}</td>
              <td class="text-capitalize">{{ member.gender }}</td>
              <td>{{ member.blood_group || 'Not set' }}</td>
              <td>
                <button type="button" class="btn btn-sm btn-outline-primary me-2" @click="openForm(member)">Edit</button>
                <button type="button" class="btn btn-sm btn-outline-secondary me-2" @click="allergyMember = member">Allergies</button>
                <button
                  v-if="member.relation !== 'self'"
                  type="button"
                  class="btn btn-sm btn-outline-danger"
                  @click="remove(member)"
                >
                  Delete
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import AllergyList from '@/components/AllergyList.vue'
import FormField from '@/components/FormField.vue'

const emptyForm = () => ({
  name: '',
  relation: 'parent',
  date_of_birth: '',
  gender: 'male',
  blood_group: ''
})

export default {
  name: 'FamilyView',
  components: { AllergyList, FormField },
  data() {
    return {
      members: [],
      form: emptyForm(),
      editing: null,
      allergyMember: null,
      showForm: false,
      loading: true,
      saving: false,
      message: '',
      fields: {},
      relations: [
        { value: 'parent', text: 'Parent' },
        { value: 'child', text: 'Child' },
        { value: 'spouse', text: 'Spouse' },
        { value: 'other', text: 'Other' }
      ],
      genders: [
        { value: 'male', text: 'Male' },
        { value: 'female', text: 'Female' },
        { value: 'other', text: 'Other' }
      ],
      bloodGroups: [
        { value: '', text: 'Not known' },
        ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => ({ value: group, text: group }))
      ]
    }
  },
  computed: {
    isSelf() {
      return Boolean(this.editing) && this.editing.relation === 'self'
    }
  },
  created() {
    this.load()
  },
  methods: {
    async load() {
      try {
        const { data } = await api.get('/patient/profiles')
        this.members = data.data
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    },
    openForm(member) {
      this.editing = member
      this.message = ''
      this.fields = {}
      this.form = member
        ? {
            name: member.name,
            relation: member.relation,
            date_of_birth: member.date_of_birth,
            gender: member.gender,
            blood_group: member.blood_group || ''
          }
        : emptyForm()
      this.showForm = true
    },
    closeForm() {
      this.showForm = false
      this.editing = null
    },
    async save() {
      this.saving = true
      this.message = ''
      this.fields = {}
      try {
        if (this.editing) {
          await api.put(`/patient/profiles/${this.editing.id}`, this.form)
        } else {
          await api.post('/patient/profiles', this.form)
        }
        this.closeForm()
        await this.load()
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message
        this.fields = fields
      } finally {
        this.saving = false
      }
    },
    async remove(member) {
      if (!window.confirm(`Delete ${member.name}?`)) return
      this.message = ''
      try {
        await api.delete(`/patient/profiles/${member.id}`)
        if (this.editing && this.editing.id === member.id) this.closeForm()
        if (this.allergyMember && this.allergyMember.id === member.id) this.allergyMember = null
        await this.load()
      } catch (error) {
        this.message = readError(error).message
      }
    },
    ageOf(dateOfBirth) {
      const [year, month, day] = dateOfBirth.split('-').map(Number)
      const today = new Date()
      const thisMonth = today.getMonth() + 1
      const hadBirthday = thisMonth > month || (thisMonth === month && today.getDate() >= day)
      const age = today.getFullYear() - year - (hadBirthday ? 0 : 1)
      return age < 1 ? 'Under 1' : age
    }
  }
}
</script>