<template>
  <div
    v-for="(addressData, idx) in onlySolrAddresses"
    :key="`addressData-${idx}`"
  >
    <input
      :id="`edit-cpts-locations-${addressData.rpps_rang}`"
      v-model="cptsLocationCheckbox"
      type="checkbox"
      class="form-checkbox"
      :name="`edit-cpts-locations-${addressData.rpps_rang}`"
      :value="addressData.rpps_rang"
      @change="handleAddressValue"
    >
    <label :for="`edit-cpts-locations-${addressData.rpps_rang}`"><strong>Adresse {{ idx + 1 }} : </strong>{{ addressData.address }}</label>
  </div>
</template>

<script setup>
  import {
    ref,
    computed,
    watch,
  } from 'vue';

  import { dequal } from 'dequal';

  const props = defineProps({
    addresses: {
      type: Array,
      default: () => ([]),
    },
    checkedAddresses: {
      type: Array,
      default: () => ([]),
    },
  });

  const emit = defineEmits(['get-addresses-val']);

  const cptsLocationCheckbox = ref([]);

  function handleAddressValue() {
    emit('get-addresses-val', {
      rppsRang: cptsLocationCheckbox.value,
    });
  }

  watch(
    () => props.checkedAddresses,
    (newCheckedAddresses, oldCheckedAddresses) => {
      // check checkbox with data from API
      if (!dequal(newCheckedAddresses, oldCheckedAddresses)) {
        cptsLocationCheckbox.value = [...new Set(newCheckedAddresses)];
      }
    },
  );

  const onlySolrAddresses = computed(() => {
    return props.addresses.filter((address) => address.action !== 'create');
  });
</script>
