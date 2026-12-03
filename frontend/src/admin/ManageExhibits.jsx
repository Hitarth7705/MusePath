import AdminCrud from "./AdminCrud";

export default function ManageExhibits() {
  return (
    <AdminCrud
      title="Manage Exhibits"
      endpoint="/exhibits"
      columns={[
        { key: "title", label: "Exhibit Title" },
        { key: "code", label: "Exhibit Code" },
        { key: "category", label: "Category" },
        { key: "location", label: "Location" },
        { key: "isPublished", label: "Published" },
      ]}
      fields={[
        {
          name: "title",
          label: "Exhibit Title",
          required: true,
        },
        {
          name: "code",
          label: "Unique Exhibit Code",
          required: true,
        },
        {
          name: "category",
          label: "Category",
        },
        {
          name: "description",
          label: "Description",
          type: "textarea",
          required: true,
        },
        {
          name: "location",
          label: "Museum Location",
        },
        {
          name: "image",
          label: "Image URL",
          type: "url",
        },
        {
          name: "audio",
          label: "Audio Guide URL",
          type: "url",
        },
        {
          name: "isPublished",
          label: "Publish Exhibit",
          type: "checkbox",
        },
      ]}
    />
  );
}