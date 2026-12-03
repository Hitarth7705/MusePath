import AdminCrud from "./AdminCrud";

export default function ManageTours() {
  return (
    <AdminCrud
      title="Manage Museum Tours"
      endpoint="/tours"
      columns={[
        { key: "title", label: "Tour Name" },
        { key: "duration", label: "Duration" },
        { key: "description", label: "Description" },
      ]}
      fields={[
        {
          name: "title",
          label: "Tour Name",
          required: true,
        },
        {
          name: "description",
          label: "Tour Description",
          type: "textarea",
        },
        {
          name: "duration",
          label: "Duration in Minutes",
          type: "number",
        },
        {
          name: "image",
          label: "Tour Image URL",
          type: "url",
        },
        {
          name: "exhibits",
          label: "Exhibit IDs (comma separated)",
          type: "array",
        },
      ]}
    />
  );
}