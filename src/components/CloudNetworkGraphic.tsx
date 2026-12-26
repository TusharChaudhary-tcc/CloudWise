export default function CloudNetworkGraphic() {
  return (
    <div className="cloud-network" role="img" aria-label="CloudWise illustration of cloud compute, storage, and network connections">
      <div className="network-grid" aria-hidden="true" />
      <svg className="network-lines" viewBox="0 0 440 300" fill="none" aria-hidden="true">
        <path className="network-line" d="M220 135 104 71M220 135 336 71M220 158 103 229M220 158 337 229M104 71v158M336 71v158" />
        <path className="data-line data-line-one" d="M108 76 214 135" />
        <path className="data-line data-line-two" d="M225 155 331 222" />
        <path className="data-line data-line-three" d="M331 78 226 137" />
      </svg>
      <div className="cloud-core">
        <svg viewBox="0 0 100 76" role="presentation" aria-hidden="true">
          <path d="M25 59h50a14 14 0 0 0 1-28 25 25 0 0 0-48-4A16 16 0 0 0 25 59Z" />
        </svg>
        <span>CloudWise</span>
        <small>WORKLOAD ENGINE</small>
      </div>
      <div className="infra-node compute-node">
        <span className="node-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m14 0h3M2 15h3m14 0h3"/></svg></span>
        <span><b>Compute</b><small>Elastic capacity</small></span>
        <i className="node-pulse" />
      </div>
      <div className="infra-node storage-node">
        <span className="node-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6m-14 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg></span>
        <span><b>Storage</b><small>Data footprint</small></span>
        <i className="node-pulse" />
      </div>
      <div className="infra-node network-node">
        <span className="node-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="m10.8 7.2-4.6 8.6m7-8.6 4.6 8.6M7.5 18h9"/></svg></span>
        <span><b>Network</b><small>Traffic flow</small></span>
        <i className="node-pulse" />
      </div>
      <div className="network-caption"><span className="network-caption-dot" /> Infrastructure mapped to your workload</div>
    </div>
  );
}
