/* Draws the scan away from the page, so the sliders stay smooth. */
import { drawScan } from '../engine/retina.js';
onmessage = ({ data }) => postMessage(drawScan({ ...data, seed: 8 }));
