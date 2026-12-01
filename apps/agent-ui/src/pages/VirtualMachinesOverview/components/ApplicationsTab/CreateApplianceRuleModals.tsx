import {
  Alert,
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type React from "react";
import { useEffect, useState } from "react";
import { ApplianceRuleFormFields } from "./ApplianceRuleFormFields";
import {
  buildRuleRequestFromForm,
  type CreateRuleFormState,
  ruleRequestToFormState,
} from "./applianceRuleRequestBuilder";
import type { ApplianceRuleRequest } from "./applianceRulesApi";

interface EditApplianceRuleFormModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  error: string | null;
  initialRequest: ApplianceRuleRequest;
  ruleId: string;
  onClose: () => void;
  onSubmit: (request: ApplianceRuleRequest, ruleId?: string) => Promise<void>;
}

export const EditApplianceRuleFormModal: React.FC<
  EditApplianceRuleFormModalProps
> = ({
  isOpen,
  isSubmitting,
  error,
  initialRequest,
  ruleId,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<CreateRuleFormState>(
    ruleRequestToFormState(initialRequest),
  );

  useEffect(() => {
    if (isOpen) {
      setForm(ruleRequestToFormState(initialRequest));
    }
  }, [initialRequest, isOpen]);

  const handleSubmit = async () => {
    const request = buildRuleRequestFromForm(form);
    await onSubmit(request, ruleId);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      variant="medium"
      aria-labelledby="edit-appliance-rule-form-title"
    >
      <ModalHeader title="Edit rule" labelId="edit-appliance-rule-form-title" />
      <ModalBody>
        <Stack hasGutter>
          {error ? (
            <StackItem>
              <Alert variant="danger" title="Unable to save rule" isInline>
                {error}
              </Alert>
            </StackItem>
          ) : null}
          <StackItem>
            <ApplianceRuleFormFields form={form} onChange={setForm} />
          </StackItem>
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button
          variant="primary"
          isLoading={isSubmitting}
          onClick={() => void handleSubmit()}
        >
          Save rule
        </Button>
        <Button variant="link" onClick={onClose} isDisabled={isSubmitting}>
          Cancel
        </Button>
      </ModalFooter>
    </Modal>
  );
};

EditApplianceRuleFormModal.displayName = "EditApplianceRuleFormModal";
