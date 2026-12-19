export type Orejime = {
  config: {
    privacyPolicyUrl: string;
    forceModal: boolean;
    forceBanner: boolean;
    translations: {
      banner: {
        title: string | null;
        description: string;
        privacyPolicyLabel: string;
        accept: string;
        acceptTitle: string;
        decline: string;
        declineTitle: string;
        configure: string;
        configureTitle: string;
      };
      modal: {
        title: string;
        description: string;
        privacyPolicyLabel: string;
        close: string;
        closeTitle: string;
        globalPreferences: string;
        acceptAll: string;
        declineAll: string;
        save: string;
        saveTitle: string;
      };
      contextual: {
        title: string;
        description: string;
        accept: string;
        accepted: string;
      };
      purpose: {
        mandatory: string;
        mandatoryTitle: string;
        exempt: string;
        exemptTitle: string;
        showMore: string;
        accept: string;
        decline: string;
        enabled: string;
        disabled: string;
        partial: string;
      };
      misc: {
        newWindowTitle: string;
        updateNeeded: string;
        poweredBy: string;
      };
    };
    purposes: Array<{
      id: string;
      title: string;
      description: string;
      isMandatory: boolean;
      cookies: (string | [string, string, string])[];
    }>;
    cookie: {
      name: string;
    };
    theme: Record<string, unknown>;
  };
  manager: Record<string, unknown>;
};
