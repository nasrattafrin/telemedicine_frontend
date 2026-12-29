<template>
  <div class="table-responsive">
    <table class="table">
      <thead>
        <tr>
          <th>Medicine</th>
          <th>Dose</th>
          <th>Time</th>
          <th>Days</th>
          <th>Note</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.id">
          <td>
            <strong>{{ item.medicine }}</strong>
            <small class="d-block">{{ item.generic_name }}, {{ item.form }}</small>
          </td>
          <td>{{ item.dose }}</td>
          <td>{{ item.frequency }}</td>
          <td>{{ item.duration_days }}</td>
          <td>{{ item.instructions }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
export default {
  name: 'MedicineTable',
  props: { items: { type: Array, required: true } }
}
</script>