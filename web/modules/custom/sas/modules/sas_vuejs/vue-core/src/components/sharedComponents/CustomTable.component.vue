<template>
  <SkeletonWrapper :loading>
    <template #loading>
      <table class="custom-table">
        <caption class="sr-only">
          Le tableau est en cours de chargement
        </caption>
        <tr>
          <th
            v-for="h in 6"
            :key="h"
            class="custom-table-header"
          >
            <Skeleton height="49px" />
          </th>
        </tr>

        <tr
          v-for="r in 4"
          :key="r"
        >
          <td
            v-for="d in 6"
            :key="d"
            class="custom-table-body-element"
          >
            <Skeleton height="49px" />
          </td>
        </tr>
      </table>
    </template>

    <template #default>
      <table
        v-if="tableRows.length"
        class="custom-table"
        v-bind="tableAttributes"
      >
        <!--table caption-->
        <caption v-if="tableCaption">
          {{ tableCaption }}
        </caption>

        <!--table headers-->
        <tr>
          <th
            v-for="(header, key) in tableHeaders"
            :key="`header-${key}`"
            class="custom-table-header"
            :class="header.class"
          >
            <button
              v-if="header.sortable"
              type="button"
              :class="`${header.sortBy ? 'arrow' : ''} ${header.sortBy}`"
              :aria-sort="!header.sortBy ? '' : `${header.sortBy === 'dsc' ? 'descending' : 'ascending'}`"
              @click="header.applySort
                ? header.applySort
                : $emit('on-table-sort', { name: key, sortBy: sortingOrder(header.sortBy) })"
            >
              {{ header.label }}
            </button>
            <template v-else>
              {{ header.label }}
            </template>
          </th>
        </tr>

        <!--table body-->
        <tr
          v-for="(rowElement, key) in tableRows"
          :key="`row-${key}`"
        >
          <td
            v-for="(currentCol, id) in rowElement"
            :key="`row-${id}`"
            class="custom-table-body-element"
            :class="currentCol.class"
            v-html="$sanitize(currentCol.value)"
          />
        </tr>
      </table>

      <slot
        v-else
        name="emptyTable"
      />
    </template>
  </SkeletonWrapper>
</template>

<script>
/**
 * This component help render a simple table component.
 * It expects at least the tableHeaders and tableRows to display the table.
 * The tableHeader prop is expected as this
 * {
 *  name_of_header1:
 *    { label: header name to display, sortable: false, applySort: function for custom sorting, class: custom class array, sortBy: how to sort asc|dsc },
 *  name_of_header2:
 *    { label: header name to display, sortable: false, applySort: function for custom sorting, class: custom class array, sortBy: how to sort asc|dsc }
 * }
 * if a header element is set to sortable and a custom sorting function is not given an event is emitted: 'on-table-sort'
 * with the name of the column header and sorting order : asc|dsc
 *
 * The tableRows prop is expected as this
 * [
 *  {
 *    name_of_header1: { value: value to display, class: custom class array },
 *    name_of_header2: { value: value to display, class: custom class array },
 *  }
 * ]
 * Every row is an element of the array and every object in it is a column
 */

import Skeleton from '@/components/sharedComponents/Skeleton/Skeleton.component.vue';
import SkeletonWrapper from '@/components/sharedComponents/Skeleton/Skeleton-wrapper.component.vue';

export default {
  components: {
    Skeleton,
    SkeletonWrapper,
  },
  props: {
    tableHeaders: {
      type: Object,
      default: () => ({}),
    },
    tableRows: {
      type: Array,
      default: () => ([]),
    },
    tableAttributes: {
      type: Object,
      default: () => ({}),
    },
    loading: {
      type: Boolean,
      default: false,
    },
    tableCaption: {
      type: String,
      default: '',
    },
  },
  emits: ['on-table-sort'],
  setup() {
    function sortingOrder(sortBy) {
      return (!sortBy || sortBy === 'dsc') ? 'asc' : 'dsc';
    }

    return {
      sortingOrder,
    };
  },
};
</script>
