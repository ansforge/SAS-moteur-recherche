<template>
  <div class="editor-selector-container">
    <button
      id="select-editors-list"
      class="editor-selector"
      :class="showEditorslist ? 'select-opened' : 'closed'"
      :aria-expanded="showEditorslist"
      aria-controls="editors-list"
      type="button"
      @click.prevent="handleDisplay"
    >
      Choisissez des options
    </button>

    <div
      v-if="showEditorslist"
      v-click-outside="closeEditorList"
      class="editor-select"
    >
      <div
        v-if="editorsList.length"
        class="editor-autocomplete"
      >
        <input
          v-model="editorsAutocomplete"
          type="search"
          autocomplete="off"
          placeholder="taper un nom"
        >
      </div>

      <ul
        id="editors-list"
        class="resetul editor-autocomplete-checkbox-list"
        role="region"
      >
        <li
          v-for="(editor, idx) in filterEditorsList"
          :key="`editor-checkbox-${idx}`"
          class="editor-checkboxs"
        >
          <input
            :id="`editor-label-${idx}`"
            v-model="selectedEditors"
            type="checkbox"
            :value="editor.id"
            class="editor-checkbox"
            @click="updateEditorsList(editor)"
          >
          <label :for="`editor-label-${idx}`">
            {{ editor.corporateName }}

            <span
              v-if="editor.isCPTSFlux && participateViaCpts"
              class="editor-cpts"
            >
              CPTS
            </span>
          </label>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
  import {
  ref,
  computed,
  watchEffect,
  } from 'vue';

  const props = defineProps({
    editorsList: {
      type: Array,
      default: () => [],
    },
    defaultEditors: {
      type: Array,
      default: () => [],
    },
    sasParticipationVia: {
      type: Number,
      default: null,
    },
  });

  const emit = defineEmits(['update-editors-list']);
  const editorsAutocomplete = ref('');
  const selectedEditors = ref([]);

  const participateViaCpts = computed(() => props.sasParticipationVia === 2);

  // autocomplete feature
  const filterEditorsList = computed(() => {
    if (editorsAutocomplete.value) {
      return props.editorsList.filter((editor) => editor.corporateName.toLowerCase().includes(editorsAutocomplete.value.toLowerCase()));
    }
    return props.editorsList;
  });

  const showEditorslist = ref(false);

  watchEffect(() => {
    // to select editors from API data
    selectedEditors.value = props.defaultEditors;
  });

  function updateEditorsList(editor) {
    emit('update-editors-list', {
      selectedEditors: editor,
      isChecked: selectedEditors.value.includes(editor.id),
    });
  }

  function handleDisplay(e) {
    e.stopPropagation();
    showEditorslist.value = !showEditorslist.value;
  }

  /**
   * on click outside of editor's list, hide editor's list && reset autocomplete value
   */
  function closeEditorList() {
    showEditorslist.value = false;
    editorsAutocomplete.value = '';
  }
</script>
