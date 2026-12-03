import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { QrCode, Download } from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";

export default function ManageQR() {
  const [exhibits, setExhibits] = useState([]);
  const [codes, setCodes] = useState({});

  useEffect(() => {
    adminApi
      .get("/exhibits")
      .then(({ data }) => setExhibits(data))
      .catch(() => toast.error("Unable to load exhibits"));
  }, []);

  const generateQR = async (id) => {
    try {
      const { data } = await adminApi.get(
        `/exhibits/${id}/qr`
      );

      setCodes((previous) => ({
        ...previous,
        [id]: data.qrCode,
      }));

      toast.success("QR code generated");
    } catch (error) {
      toast.error("QR generation failed");
    }
  };

  return (
    <>
      <div className="mp-page-heading">
        <div>
          <h1>QR Code Management</h1>
          <p>Generate QR codes for museum exhibits.</p>
        </div>
      </div>

      <div className="mp-resource-grid">
        {exhibits.map((exhibit, index) => (
          <motion.div
            className="mp-resource-card"
            key={exhibit._id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(index * 0.08, 0.5) }}
            whileHover={{ y: -5 }}
          >
            <div className="mp-qr-preview">
              {codes[exhibit._id] ? (
                <motion.img
                  src={codes[exhibit._id]}
                  alt={`QR code for ${exhibit.title}`}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                />
              ) : (
                <QrCode size={85} />
              )}
            </div>

            <h3>{exhibit.title}</h3>
            <p>{exhibit.code}</p>

            <button
              className="mp-primary"
              onClick={() => generateQR(exhibit._id)}
            >
              Generate QR
            </button>

            {codes[exhibit._id] && (
              <a
                className="mp-secondary"
                href={codes[exhibit._id]}
                download={`${exhibit.code}-QR.png`}
              >
                <Download size={17} />
                Download QR
              </a>
            )}
          </motion.div>
        ))}
      </div>
    </>
  );
}