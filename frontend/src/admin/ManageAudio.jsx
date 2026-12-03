import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Headphones, Save } from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";

export default function ManageAudio() {
  const [exhibits, setExhibits] = useState([]);

  useEffect(() => {
    adminApi
      .get("/exhibits")
      .then(({ data }) => setExhibits(data))
      .catch(() => toast.error("Unable to load exhibits"));
  }, []);

  const updateAudio = (id, value) => {
    setExhibits((previous) =>
      previous.map((exhibit) =>
        exhibit._id === id
          ? { ...exhibit, audio: value }
          : exhibit
      )
    );
  };

  const saveAudio = async (exhibit) => {
    try {
      if (exhibit.audio) {
        const url = new URL(exhibit.audio);

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Invalid audio URL");
        }
      }

      await adminApi.put(`/exhibits/${exhibit._id}`, {
        audio: exhibit.audio || "",
      });

      toast.success("Audio guide updated");
    } catch (error) {
      toast.error("Unable to save audio guide");
    }
  };

  return (
    <>
      <div className="mp-page-heading">
        <div>
          <h1>Audio Guide Management</h1>
          <p>Manage audio descriptions for every exhibit.</p>
        </div>
      </div>

      <div className="mp-resource-grid">
        {exhibits.map((exhibit) => (
          <motion.div
            className="mp-resource-card"
            key={exhibit._id}
            whileHover={{ y: -5 }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mp-audio-icon">
              <Headphones size={36} />
            </div>

            <h3>{exhibit.title}</h3>
            <p>{exhibit.code}</p>

            <input
              type="url"
              placeholder="Audio file URL"
              value={exhibit.audio || ""}
              onChange={(e) =>
                updateAudio(exhibit._id, e.target.value)
              }
            />

            {exhibit.audio && (
              <audio
                controls
                preload="none"
                src={exhibit.audio}
              />
            )}

            <button
              className="mp-primary"
              onClick={() => saveAudio(exhibit)}
            >
              <Save size={17} />
              Save Audio
            </button>
          </motion.div>
        ))}
      </div>
    </>
  );
}