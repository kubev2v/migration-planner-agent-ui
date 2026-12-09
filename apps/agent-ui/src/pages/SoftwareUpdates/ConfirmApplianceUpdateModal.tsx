import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@patternfly/react-core";
import type React from "react";

interface ConfirmApplianceUpdateModalProps {
  isOpen: boolean;
  currentVersion: string;
  availableVersion: string;
  isConfirming?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmApplianceUpdateModal: React.FC<
  ConfirmApplianceUpdateModalProps
> = ({
  isOpen,
  currentVersion,
  availableVersion,
  isConfirming = false,
  onConfirm,
  onClose,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} variant="medium">
    <ModalHeader title="Update appliance" />
    <ModalBody>
      Update from version {currentVersion} to {availableVersion}? The appliance
      will shut down for a few minutes while the update is in progress. Your
      collected reports will remain available.
    </ModalBody>
    <ModalFooter>
      <Button
        variant="primary"
        isLoading={isConfirming}
        isDisabled={isConfirming}
        onClick={onConfirm}
      >
        Update now
      </Button>
      <Button variant="link" onClick={onClose} isDisabled={isConfirming}>
        Cancel
      </Button>
    </ModalFooter>
  </Modal>
);

ConfirmApplianceUpdateModal.displayName = "ConfirmApplianceUpdateModal";
