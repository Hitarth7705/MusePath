import AdminCrud from "./AdminCrud";

export default function ManageFeedback() {
  return (
    <AdminCrud
      title="Visitor Feedback"
      endpoint="/feedback"
      allowCreate={false}
      allowEdit={false}
      fields={[]}
      columns={[
        { key: "name", label: "Visitor" },
        { key: "rating", label: "Rating" },
        { key: "message", label: "Feedback" },
        { key: "createdAt", label: "Submitted On" },
      ]}
    />
  );
}