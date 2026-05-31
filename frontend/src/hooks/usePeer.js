import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

const usePeer = () => {
  const peerRef = useRef(null);
  const [peerId, setPeerId] = useState(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Dynamically derive backend PeerJS settings from VITE_API_URL or defaults
    const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
    let host = "localhost";
    let port = 3000;
    let secure = false;

    try {
      const url = new URL(backendUrl);
      host = url.hostname;
      port = url.port ? parseInt(url.port) : (url.protocol === "https:" ? 443 : 80);
      secure = url.protocol === "https:";
    } catch (e) {
      console.error("[PeerJS] Failed to parse backendUrl, falling back to localhost:3000", e);
    }

    console.log(`[PeerJS Connect] Connecting to PeerJS Server on ${secure ? 'https' : 'http'}://${host}:${port}/peerjs`);

    const peer = new Peer(undefined, {
      host,
      port,
      path: "/peerjs",
      secure,
      debug: 3, // Enable high logging for connection diagnostics
    });

    peer.on("open", (id) => {
      console.log(`[DIAGNOSTIC - 1. PEER ID GENERATED] Peer established successfully. Peer ID: ${id}`);
      setPeerId(id);
      setIsReady(true);
    });

    peer.on("error", (err) => {
      console.error("[PEER ERROR] PeerJS connection error:", err);
    });

    peerRef.current = peer;

    return () => {
      if (peer) {
        console.log(`[PEER CLEANUP] Destroying PeerJS instance for Peer ID: ${peer.id}`);
        peer.destroy();
      }
    };
  }, []);

  return { peer: peerRef.current, peerId, isReady };
};

export default usePeer;
