import Swal from "sweetalert2";

/** SweetAlert2 question about something that can't simply be undone, with the app's buttons. Use `.fire({ title, text… })`. */
export const confirmDialog = Swal.mixin({
  icon: "warning",
  showCancelButton: true,
  buttonsStyling: false,
  customClass: {
    confirmButton: "btn btn-danger rounded-pill px-4 mx-1",
    cancelButton: "btn btn-light rounded-pill px-4 mx-1",
  },
});
