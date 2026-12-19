export default class EditorListClass {
  constructor(editorList) {
    this.editorList = editorList.map(({ id, corporateName, flux }) => {
      const cptsFlux = flux.find(({ version }) => version.toLowerCase().includes('cpts'));

      return {
        id,
        corporateName,
        isCPTSFlux: !!cptsFlux,
        isDisabled: false,
      };
    });
  }

  getEditorNameList = () => this.editorList;
}
