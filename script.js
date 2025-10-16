const apiUrl = "http://localhost:3000";
const dropArea = $("#dropZone");
const fileInput = $("#fileInput");
const preview = $("#preview");

dropArea.on("click", (e) => {
  if ($(e.target).is("#fileInput") || $(e.target).closest("#fileInput").length)
    return;
  fileInput[0].click();
});
fileInput.on("click", (e) => {
  e.stopPropagation();
});

dropArea.on("dragover", (e) => {
  e.preventDefault();
  dropArea.addClass("dragover");
});

dropArea.on("dragleave", () => dropArea.removeClass("dragover"));

dropArea.on("drop", (e) => {
  e.preventDefault();
  dropArea.removeClass("dragover");
  const files = e.originalEvent.dataTransfer.files;
  previewFiles(files);
  handleFiles(files);
});

fileInput.on("change", (e) => {
  previewFiles(e.target.files);
  handleFiles(e.target.files);
});

function previewFiles(files) {
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = $("<img>").attr("src", e.target.result).css({
        width: "120px",
        height: "120px",
        objectFit: "cover",
        borderRadius: "10px",
        border: "1px solid #ccc",
        margin: "5px",
      });
      preview.append(img);
    };
    reader.readAsDataURL(file);
  }
}

function handleFiles(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append("images", file);
  }

  $.ajax({
    url: `${apiUrl}/upload`,
    method: "POST",
    data: formData,
    processData: false,
    contentType: false,
    success: function () {
      Swal.fire({
        title: "Uploaded!",
        text: "Your images have been uploaded successfully.",
        icon: "success",
        confirmButtonColor: "#3085d6",
      }).then(() => loadImages());
    },
    error: function () {
      Swal.fire("Error", "Upload failed", "error");
    },
  });
}

function loadImages() {
  $.ajax({
    url: `${apiUrl}/images`,
    method: "GET",
    success: function (images) {
      preview.empty();

      if (!images || images.length === 0) {
        preview.html("<p class='text-center text-muted'>No images yet.</p>");
        return;
      }

      images.forEach((img) => {
        const card = $(`
          <div class="image-card" data-id="${img.id}">
            <img src="${apiUrl}${img.path}" alt="${img.filename}" />
          </div>
        `);

        card.on("click", function () {
          const overlay = $(`
            <div class="fullscreen-view">
              <span class="close-btn">&times;</span>
              <img src="${apiUrl}${img.path}" alt="${img.filename}" />
            </div>
          `);

          $("body").append(overlay);
          setTimeout(() => overlay.addClass("active"), 10);

          overlay.find(".close-btn").on("click", function (e) {
            e.stopPropagation();

            Swal.fire({
              title: "Delete this image?",
              text: "You won't be able to recover it!",
              icon: "warning",
              showCancelButton: true,
              confirmButtonColor: "#d33",
              cancelButtonColor: "#3085d6",
              confirmButtonText: "Yes, delete it!",
              allowOutsideClick: false,
              allowEscapeKey: false,
            }).then((result) => {
              if (result.isConfirmed) {
                $.ajax({
                  url: `${apiUrl}/images/${img.id}`,
                  method: "DELETE",
                  success: function () {
                    Swal.fire({
                      title: "Deleted!",
                      text: "Your image has been deleted successfully.",
                      icon: "success",
                      confirmButtonText: "OK",
                      allowOutsideClick: false,
                      allowEscapeKey: false,
                      didOpen: () => {
                        $(".swal2-container").css("z-index", "20000");
                      },
                    }).then(() => {
                      overlay.removeClass("active");
                      setTimeout(() => overlay.remove(), 300);
                      loadImages();
                    });
                  },
                  error: function () {
                    Swal.fire({
                      title: "Error",
                      text: "Failed to delete image.",
                      icon: "error",
                      confirmButtonText: "OK",
                      allowOutsideClick: false,
                      allowEscapeKey: false,
                    });
                  },
                });
              }
            });
          });

          overlay.on("click", function (e) {
            if (!$(e.target).is("img")) {
              overlay.removeClass("active");
              setTimeout(() => overlay.remove(), 300);
            }
          });
        });

        preview.append(card);
      });
    },
  });
}

$(document).ready(loadImages);

document.addEventListener("DOMContentLoaded", () => {
  const elementsToObserve = [
    ".main-image-2",
    ".main-text",
    ".numbers",
    ".people-text",
    ".card-1",
    ".card-2",
    ".card-3",
    ".pricing",
  ];

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("active");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 }
  );

  // Observe all elements
  elementsToObserve.forEach((selector) => {
    const elements = document.querySelectorAll(selector);
    elements.forEach((element) => {
      observer.observe(element);
    });
  });
});
