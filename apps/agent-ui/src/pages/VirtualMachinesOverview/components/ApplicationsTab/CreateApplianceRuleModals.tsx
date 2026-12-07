import {
  Alert,
  Modal,
  ModalBody,
  ModalHeader,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type React from "react";
import { CreateApplianceRuleForm } from "../../../ApplianceRules/CreateApplianceRuleForm";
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
          {isOpen ? (
            <StackItem>
              <CreateApplianceRuleForm
                initialRequest={initialRequest}
                isLoading={isSubmitting}
                submitLabel="Save rule"
                onCancel={onClose}
                onSubmit={(request) => onSubmit(request, ruleId)}
              />
            </StackItem>
          ) : null}
        </Stack>
      </ModalBody>
    </Modal>
  );
};

EditApplianceRuleFormModal.displayName = "EditApplianceRuleFormModal";
