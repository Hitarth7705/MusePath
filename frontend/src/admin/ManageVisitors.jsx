import AdminCrud from "./AdminCrud";

export default function ManageVisitors() {
  return (
    <AdminCrud
      title="Registered Visitors"
      endpoint="/visitors"
      readOnly={true}
      fields={[]}
      columns={[
        { key: "name", label: "Visitor Name" },
        { key: "email", label: "Email Address" },
        { key: "createdAt", label: "Registration Date" },
      ]}
    />
  );
}