// File generated from our OpenAPI spec by Stainless. See CONTRIBUTING.md for details.

import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';
import { path } from '../internal/utils/path';

export class DataPlanes extends APIResource {
  /**
   * Creates a new data plane object. Persists the rendered data plane spec, and
   * returns 202 with the data plane in status=requested. Requires BYOC enabled org
   * and org admin. The cloud of the control plane selects the AWS, the Azure, or the
   * GCP request. For AWS, the control plane uses the organization's assigned
   * external ID to assume the AWS role. Configure that ID in the role's trust policy
   * before creating a data plane. For Azure, the control plane uses the Entra tenant
   * and the resource group in the request. For GCP, the control plane impersonates
   * the provisioner service account in the request. That service account must be in
   * the request's project, and its description must be the organization's assigned
   * external ID.
   */
  create(body: DataPlaneCreateParams, options?: RequestOptions): APIPromise<DataPlane> {
    return this._client.post('/orgs/current/data-planes', { body, ...options });
  }

  /**
   * Returns a data plane and its saved provisioning settings in any lifecycle state.
   * Requires BYOC and organization:infrastructure:read.
   */
  retrieve(id: string, options?: RequestOptions): APIPromise<DataPlane> {
    return this._client.get(path`/orgs/current/data-planes/${id}`, options);
  }

  /**
   * Update specific settings for a data plane owned by the caller's organization.
   */
  update(id: string, body: DataPlaneUpdateParams, options?: RequestOptions): APIPromise<DataPlane> {
    return this._client.patch(path`/orgs/current/data-planes/${id}`, { body, ...options });
  }

  /**
   * Returns up to 50 data planes owned by the caller's organization across all
   * lifecycle states. Sorted by status priority (active first), then newest first.
   * Requires BYOC to be enabled for the org. Omit view or use view=FULL for the full
   * response (requires organization:infrastructure:read). view=SUMMARY returns only
   * id, name, api_url, status, and workspaces and requires organization:read or
   * organization:infrastructure:read. Without infrastructure read, workspace
   * references are limited to the caller's memberships.
   */
  list(
    query: DataPlaneListParams | null | undefined = {},
    options?: RequestOptions,
  ): APIPromise<DataPlaneListResponse> {
    return this._client.get('/orgs/current/data-planes', { query, ...options });
  }

  /**
   * Verifies that the stored customer AWS role has delete permissions, that the
   * stored Azure subscription is reachable, or that the stored GCP provisioner
   * service account can be impersonated. Then removes linked workspaces and starts
   * asynchronous deprovisioning for an active or provisioning_failed data plane
   * owned by the caller's organization. Azure and GCP data planes can also be
   * deleted while provisioning. Requires BYOC to be enabled for the org and
   * organization:infrastructure:manage.
   */
  delete(id: string, options?: RequestOptions): APIPromise<DataPlane> {
    return this._client.delete(path`/orgs/current/data-planes/${id}`, options);
  }
}

export interface AwsDataPlaneCreateRequest {
  /**
   * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
   * letter or digit, not starting with internal, and unique in the organization. On
   * GCP: at most 21 characters, starting with a letter.
   */
  name: string;

  /**
   * Region must be a region that this control plane allows. On AWS it needs at least
   * 2 availability zones.
   */
  region: string;

  /**
   * RoleARN is the customer IAM role that LangSmith assumes to create the data
   * plane: arn:aws:iam::<account ID>:role/<name>.
   */
  role_arn: string;

  /**
   * AdditionalTags go on every AWS resource that LangSmith creates. At most 40, with
   * unique case-insensitive keys. Reserved keys such as Name, managed_by and aws:\*
   * are refused.
   */
  additional_tags?: Array<AwsDataPlaneCreateRequest.AdditionalTag>;

  /**
   * BYOIAM uses IAM roles from the LangSmith BYOIAM Terraform module instead of
   * roles that LangSmith creates. Off by default.
   */
  byoiam?: AwsDataPlaneCreateRequest.Byoiam;

  /**
   * BYOVPC deploys into an existing customer VPC instead of creating one. vpc_cidr
   * must then be omitted.
   */
  byovpc?: AwsDataPlaneCreateRequest.Byovpc;

  /**
   * CustomDomain serves the data plane at a customer hostname. It cannot change
   * after creation.
   */
  custom_domain?: AwsDataPlaneCreateRequest.CustomDomain;

  /**
   * CustomerManagedKeys encrypts data plane storage with customer-managed KMS keys.
   */
  customer_managed_keys?: AwsDataPlaneCreateRequest.CustomerManagedKeys;

  /**
   * Use a public EKS API endpoint restricted to LangSmith control-plane egress IPs
   * instead of creating a managed PrivateLink endpoint service. Defaults to false.
   */
  eks_api_privatelink_disabled?: boolean;

  /**
   * Ingress restricts inbound access to the data plane load balancer.
   */
  ingress?: AwsDataPlaneCreateRequest.Ingress;

  /**
   * SandboxesEnabled turns on sandboxes when the data plane is created. Defaults to
   * false.
   */
  is_sandboxes_enabled?: boolean;

  /**
   * LoadBalancerType is NLB (default) or ALB. Choose ALB to attach your own AWS WAF
   * web ACL.
   */
  load_balancer_type?: 'NLB' | 'ALB';

  /**
   * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
   * When true on AWS with byovpc, public_subnet_ids is required.
   */
  public_load_balancer?: boolean;

  /**
   * Tier selects the initial size and availability of the data plane. DEV is smaller
   * and not highly available. Defaults to PROD. The tier applies only at creation
   * and is not returned when the data plane is read.
   */
  tier?: 'PROD' | 'DEV';

  /**
   * TraceStorage selects the run and trace store. Defaults to SMITHDB.
   */
  trace_storage?: 'CLICKHOUSE' | 'SMITHDB';

  /**
   * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
   * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
   * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
   */
  vpc_cidr?: string;
}

export namespace AwsDataPlaneCreateRequest {
  export interface AdditionalTag {
    key: string;

    value?: string;
  }

  /**
   * BYOIAM uses IAM roles from the LangSmith BYOIAM Terraform module instead of
   * roles that LangSmith creates. Off by default.
   */
  export interface Byoiam {
    /**
     * Use customer-managed IAM roles created by the LangSmith BYOIAM Terraform module.
     */
    is_enabled?: boolean;

    /**
     * Custom names of the customer-managed IAM resources. Requires is_enabled.
     */
    resource_names?: Byoiam.ResourceNames;
  }

  export namespace Byoiam {
    /**
     * Custom names of the customer-managed IAM resources. Requires is_enabled.
     */
    export interface ResourceNames {
      /**
       * Name of the Karpenter node instance profile. Supply the module's
       * karpenter_instance_profile_name output.
       */
      karpenter_instance_profile_name?: string;

      /**
       * Role names keyed by role, such as eks-cluster-role. Supply the module's
       * role_names output.
       */
      role_names?: { [key: string]: string };
    }
  }

  /**
   * BYOVPC deploys into an existing customer VPC instead of creating one. vpc_cidr
   * must then be omitted.
   */
  export interface Byovpc {
    /**
     * PrivateAppSubnetIDs are 2 or 3 unique private subnets for application workloads.
     */
    private_app_subnet_ids?: Array<string>;

    /**
     * PrivateDBSubnetIDs are 2 or 3 unique private subnets for databases. They may
     * repeat private_app_subnet_ids.
     */
    private_db_subnet_ids?: Array<string>;

    /**
     * PublicSubnetIDs are up to 3 public subnets for an internet-facing load balancer,
     * required when public_load_balancer is true. They cannot also be private subnets.
     */
    public_subnet_ids?: Array<string>;

    /**
     * VPCID is the ID of the existing VPC, for example vpc-0123456789abcdef0.
     */
    vpc_id?: string;
  }

  /**
   * CustomDomain serves the data plane at a customer hostname. It cannot change
   * after creation.
   */
  export interface CustomDomain {
    /**
     * CertificateARN is an ISSUED ACM certificate for hostname and \*.hostname, in the
     * data plane region and role_arn account, tagged managed_by=langsmith.
     */
    certificate_arn: string;

    /**
     * Hostname, such as langsmith.example.com. Point it and \*.hostname at the load
     * balancer. LangSmith creates no public DNS records.
     */
    hostname: string;
  }

  /**
   * CustomerManagedKeys encrypts data plane storage with customer-managed KMS keys.
   */
  export interface CustomerManagedKeys {
    /**
     * KMS key ARN that encrypts S3, EBS, EKS secrets, RDS, ElastiCache, and Secrets
     * Manager secrets. Must be in the data plane region.
     */
    key_arn?: string;

    /**
     * KMS key ARNs keyed by service: s3, ebs, eks, rds, elasticache, or
     * secretsmanager. Each overrides key_arn for its service. Without key_arn,
     * services not listed keep AWS-managed encryption.
     */
    service_key_arns?: { [key: string]: string };
  }

  /**
   * Ingress restricts inbound access to the data plane load balancer.
   */
  export interface Ingress {
    /**
     * IPv4 CIDR blocks allowed to reach the data plane load balancer on port 443.
     * Empty allows all sources. On AWS, a private load balancer also always allows the
     * data plane VPC CIDR. On GCP, the load balancer also always allows the cluster's
     * node and pod CIDRs.
     */
    allowed_source_cidrs?: Array<string>;
  }
}

export interface AzureDataPlaneCreateRequest {
  /**
   * EntraTenantID is the Microsoft Entra tenant of the resource group.
   */
  azure_entra_tenant_id: string;

  /**
   * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
   * letter or digit, not starting with internal, and unique in the organization. On
   * GCP: at most 21 characters, starting with a letter.
   */
  name: string;

  /**
   * Region must be a region that this control plane allows. On AWS it needs at least
   * 2 availability zones.
   */
  region: string;

  /**
   * ResourceGroupID is /subscriptions/<subscription ID>/resourceGroups/<name>: the
   * group that the LangSmith BYOC Terraform module created for this data plane. It
   * must contain only the data plane Key Vault. LangSmith deletes the group when the
   * data plane is deleted.
   */
  resource_group_id: string;

  /**
   * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
   * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
   * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
   */
  vpc_cidr: string;

  /**
   * AdditionalTags are added to every Azure resource that LangSmith creates. Azure
   * allows only 15 tags on DNS resources, so the limit is 14 plus the managed_by
   * system tag.
   */
  additional_tags?: Array<AzureDataPlaneCreateRequest.AdditionalTag>;

  /**
   * Use customer-managed identities created by the LangSmith BYOC Terraform module
   * with byo_iam = true. LangSmith then needs no User Access Administrator
   * assignment on the resource group.
   */
  byoiam?: AzureDataPlaneCreateRequest.Byoiam;

  /**
   * CustomHostname is the data plane hostname, such as langsmith.example.com. Write
   * the certificate chain and the unencrypted PKCS#8 key as one PEM secret,
   * langsmith-tls, in the data plane Key Vault. Point the hostname and \*.hostname
   * at the ingress address. LangSmith makes no DNS records and no certificates for
   * it. It cannot change after creation. Omit it for
   * <data plane ID>.<LangSmith BYOC zone>.
   */
  custom_hostname?: string;

  /**
   * PrivateLink adds an Azure Private Link Service, so private endpoints in other
   * VNets reach the data plane without peering. Requires a private load balancer.
   * Defaults to false.
   */
  private_link?: boolean;

  /**
   * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
   * When true on AWS with byovpc, public_subnet_ids is required.
   */
  public_load_balancer?: boolean;

  /**
   * SandboxesEnabled deploys LangSmith sandboxes in the data plane. Defaults to
   * false: an idle sandbox host is one node that runs all the time.
   */
  sandboxes_enabled?: boolean;

  /**
   * Tier selects the initial size and availability of the data plane. PROD adds a
   * zone-redundant PostgreSQL standby where the region supports it. DEV is smaller
   * and not highly available. Defaults to PROD. The tier applies only at creation
   * and is not returned when the data plane is read.
   */
  tier?: 'PROD' | 'DEV';
}

export namespace AzureDataPlaneCreateRequest {
  export interface AdditionalTag {
    key: string;

    value?: string;
  }

  /**
   * Use customer-managed identities created by the LangSmith BYOC Terraform module
   * with byo_iam = true. LangSmith then needs no User Access Administrator
   * assignment on the resource group.
   */
  export interface Byoiam {
    /**
     * True when the customer created the data plane IAM resources.
     */
    is_enabled?: boolean;
  }
}

export interface DataPlane {
  id?: string;

  api_url?: string;

  created_at?: string;

  custom_domain?: DataPlane.CustomDomain;

  firewall?: DataPlane.Firewall;

  fleet_oidc?: DataPlane.FleetOidc;

  /**
   * ImageRegistry is the customer's repository a GCP data plane pulls LangSmith's
   * images from. Omitted when it pulls them from LangSmith's registry.
   */
  image_registry?: DataPlane.ImageRegistry;

  ingress?: DataPlane.Ingress;

  maintenance_window?: string;

  name?: string;

  provisioning_settings?: DataPlane.ProvisioningSettings;

  region?: string;

  /**
   * SandboxHosts sizes the pool of hosts that run sandboxes. AWS only; omitted when
   * sandboxes are off.
   */
  sandbox_hosts?: DataPlane.SandboxHosts;

  status?:
    | 'requested'
    | 'provisioning'
    | 'provisioning_failed'
    | 'active'
    | 'updating'
    | 'inactive'
    | 'deprovisioning'
    | 'deleted'
    | 'revoked';

  status_updated_at?: string;

  ttl?: DataPlane.Ttl;

  workspaces?: Array<DataPlane.Workspace>;
}

export namespace DataPlane {
  export interface CustomDomain {
    /**
     * CertificateSecretID is the Secret Manager secret with the customer's
     * certificate.
     */
    certificate_secret_id?: string;

    /**
     * DNSRecords are the records to add in the hostname's DNS zone. Each appears once
     * its value is known, so the list fills in during provisioning. Omitted when the
     * data plane's live state cannot be read.
     */
    dns_records?: Array<CustomDomain.DNSRecord>;

    /**
     * Hostname is the customer hostname, such as langsmith.example.com.
     */
    hostname?: string;
  }

  export namespace CustomDomain {
    export interface DNSRecord {
      /**
       * Name is the record's fully qualified name.
       */
      name?: string;

      /**
       * Type is the record type: A or CNAME.
       */
      type?: 'A' | 'CNAME';

      /**
       * Value is the IP address of an A record, or the target of a CNAME record.
       */
      value?: string;
    }
  }

  export interface Firewall {
    /**
     * AllowHTTP is whether outbound plain HTTP is allowed in addition to HTTPS.
     */
    allow_http: boolean;

    /**
     * AllowedCidrs maps each IPv4 CIDR that workloads may reach to the TCP ports
     * allowed on it.
     */
    allowed_cidrs: { [key: string]: Array<number> };

    /**
     * AllowedDomains are the domains that workloads may reach.
     */
    allowed_domains: Array<string>;
  }

  export interface FleetOidc {
    /**
     * Audience is the audience that tokens must carry. Required when enabled.
     */
    audience: string;

    /**
     * EmailClaim is the token claim that holds the user email. Defaults to email.
     */
    email_claim: string;

    /**
     * GroupsClaim is the token claim that holds the user groups. Defaults to groups.
     */
    groups_claim: string;

    /**
     * Enabled is whether Fleet accepts tokens from the OIDC provider.
     */
    is_enabled: boolean;

    /**
     * IssuerURL is the provider's HTTPS issuer URL, without credentials, query or
     * fragment. Required when enabled.
     */
    issuer_url: string;

    /**
     * Provider is a label for the identity provider. Defaults to custom-oidc.
     */
    provider: string;

    /**
     * SubjectClaim is the token claim that identifies the user. Defaults to sub.
     */
    subject_claim: string;

    /**
     * TenantClaim is the claim that selects a workspace through tenant_mappings.
     * Required when enabled with mappings.
     */
    tenant_claim: string;

    /**
     * TenantMappings maps tenant claim values to workspace UUIDs. At most 500
     * mappings.
     */
    tenant_mappings: { [key: string]: string };
  }

  /**
   * ImageRegistry is the customer's repository a GCP data plane pulls LangSmith's
   * images from. Omitted when it pulls them from LangSmith's registry.
   */
  export interface ImageRegistry {
    /**
     * Location is the repository's location, such as us-central1.
     */
    location: string;

    /**
     * RepositoryID is the repository's ID: 1 to 63 lowercase letters, digits or
     * hyphens, starting with a letter and ending with a letter or digit.
     */
    repository_id: string;
  }

  export interface Ingress {
    /**
     * IPv4 CIDR blocks allowed to reach the data plane load balancer on port 443.
     * Empty allows all sources. On AWS, a private load balancer also always allows the
     * data plane VPC CIDR. On GCP, the load balancer also always allows the cluster's
     * node and pod CIDRs.
     */
    allowed_source_cidrs?: Array<string>;
  }

  export interface ProvisioningSettings {
    /**
     * AdditionalTags are the customer tags on the cloud resources. GCP data planes
     * have none.
     */
    additional_tags?: { [key: string]: string };

    /**
     * EntraTenantID is the Microsoft Entra tenant of the resource group.
     */
    azure_entra_tenant_id?: string;

    /**
     * BYOIAM reports customer-managed IAM on AWS and Azure data planes.
     */
    byoiam?: ProvisioningSettings.Byoiam;

    /**
     * BYOVPC is the existing customer VPC that the data plane uses.
     */
    byovpc?: ProvisioningSettings.Byovpc;

    /**
     * Cloud is the cloud provider of the data plane: AWS, AZURE or GCP.
     */
    cloud?: 'AWS' | 'AZURE' | 'GCP';

    /**
     * ProjectID is the customer project that hosts the data plane.
     */
    gcp_project_id?: string;

    /**
     * IsEKSAPIPrivateLinkDisabled is true when the EKS API is public, limited to
     * LangSmith control-plane egress IPs, instead of PrivateLink.
     */
    is_eks_api_privatelink_disabled?: boolean;

    /**
     * IsGCPBYOIAMEnabled is true when the customer created the data plane service
     * accounts. It has its own name because AWS has the byoiam object.
     */
    is_gcp_byoiam_enabled?: boolean;

    /**
     * IsPublicLoadBalancer is true when the data plane load balancer is
     * internet-facing.
     */
    is_public_load_balancer?: boolean;

    /**
     * IsSandboxesEnabled is whether sandboxes are turned on.
     */
    is_sandboxes_enabled?: boolean;

    /**
     * LoadBalancerType is the load balancer in front of the data plane ingress.
     */
    load_balancer_type?: 'NLB' | 'ALB';

    /**
     * ProvisionerServiceAccount is the customer service account that the control plane
     * impersonates.
     */
    provisioner_service_account?: string;

    /**
     * ResourceGroupID is /subscriptions/<subscription ID>/resourceGroups/<name>, the
     * group of the data plane.
     */
    resource_group_id?: string;

    /**
     * RoleARN is the customer IAM role that LangSmith assumes to manage the data
     * plane.
     */
    role_arn?: string;

    /**
     * TraceStorage is the run and trace store. It is SMITHDB when SmithDB is enabled
     * and serves queries, and CLICKHOUSE otherwise, including for data planes created
     * before this setting existed.
     */
    trace_storage?: 'CLICKHOUSE' | 'SMITHDB';

    /**
     * VPCCIDR is the effective AWS VPC, Azure VNet, or GCP VPC network CIDR, including
     * for customer-managed VPCs.
     */
    vpc_cidr?: string;
  }

  export namespace ProvisioningSettings {
    /**
     * BYOIAM reports customer-managed IAM on AWS and Azure data planes.
     */
    export interface Byoiam {
      /**
       * True when the customer created the data plane IAM resources.
       */
      is_enabled?: boolean;
    }

    /**
     * BYOVPC is the existing customer VPC that the data plane uses.
     */
    export interface Byovpc {
      /**
       * PrivateAppSubnetIDs are 2 or 3 unique private subnets for application workloads.
       */
      private_app_subnet_ids?: Array<string>;

      /**
       * PrivateDBSubnetIDs are 2 or 3 unique private subnets for databases. They may
       * repeat private_app_subnet_ids.
       */
      private_db_subnet_ids?: Array<string>;

      /**
       * PublicSubnetIDs are up to 3 public subnets for an internet-facing load balancer,
       * required when public_load_balancer is true. They cannot also be private subnets.
       */
      public_subnet_ids?: Array<string>;

      /**
       * VPCID is the ID of the existing VPC, for example vpc-0123456789abcdef0.
       */
      vpc_id?: string;
    }
  }

  /**
   * SandboxHosts sizes the pool of hosts that run sandboxes. AWS only; omitted when
   * sandboxes are off.
   */
  export interface SandboxHosts {
    /**
     * HeadroomHosts is how many empty hosts are kept ready above current need.
     */
    headroom_hosts: number;

    /**
     * MaxHosts is the most sandbox hosts the pool scales up to.
     */
    max_hosts: number;

    /**
     * MaxHostsLimit is the highest max_hosts this data plane accepts. Contact
     * LangChain to raise it.
     */
    max_hosts_limit: number;

    /**
     * MinHosts is the fewest sandbox hosts kept running, even when no sandboxes run.
     * Raise it before a large burst so sandboxes start without waiting for new hosts.
     */
    min_hosts: number;
  }

  export interface Ttl {
    /**
     * Enabled is whether blob retention applies.
     */
    enabled: boolean;

    /**
     * LongDays is the long blob retention period in days.
     */
    long_days: number;

    /**
     * ShortDays is the short blob retention period in days.
     */
    short_days: number;
  }

  export interface Workspace {
    id?: string;

    name?: string;
  }
}

export interface GcpDataPlaneCreateRequest {
  /**
   * ProjectID is the customer project that hosts the data plane.
   */
  gcp_project_id: string;

  /**
   * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
   * letter or digit, not starting with internal, and unique in the organization. On
   * GCP: at most 21 characters, starting with a letter.
   */
  name: string;

  /**
   * ProvisionerServiceAccount is the customer service account that the control plane
   * impersonates to create the data plane resources. It must be in the project, and
   * its description must be the organization's external ID.
   */
  provisioner_service_account: string;

  /**
   * Region must be a region that this control plane allows. On AWS it needs at least
   * 2 availability zones.
   */
  region: string;

  /**
   * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
   * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
   * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
   */
  vpc_cidr: string;

  /**
   * Use customer-managed service accounts created by the LangSmith GCP BYOC
   * Terraform module with byo_iam = true.
   */
  byoiam_enabled?: boolean;

  /**
   * CertificateSecretID is a Secret Manager secret in gcp_project_id, whose ID
   * starts with ls- and is at most 100 characters, with the customer's certificate
   * for custom_hostname and \*.custom_hostname: the certificate chain and the
   * unencrypted private key as one PEM. The data plane reads its latest version
   * every hour, so the customer renews it by adding a version. The data plane does
   * not wait for it. Required with custom_hostname. It cannot change after creation.
   */
  certificate_secret_id?: string;

  /**
   * CustomHostname is the data plane hostname, such as langsmith.example.com.
   * Requires certificate_secret_id. The data plane lists the DNS records to add: the
   * hostname, and \*.hostname for scale-to-zero deployments, to the ingress address.
   * LangSmith makes no public DNS records and no certificate for it. It cannot
   * change after creation. Omit it for <data plane ID>.<LangSmith BYOC zone>.
   */
  custom_hostname?: string;

  /**
   * ImageRegistry is an Artifact Registry Docker repository in gcp_project_id that
   * LangSmith copies its images into, for the data plane to pull them from. The
   * customer creates it. With byoiam_enabled, the customer also creates the
   * langsmith-image-mirror service account and gives it
   * roles/artifactregistry.writer on the repository; otherwise LangSmith grants
   * that. LangSmith never deletes images from it. Until a rollout first copies the
   * images, the data plane pulls them from LangSmith's registry. Omit it to always
   * pull from LangSmith's registry.
   */
  image_registry?: GcpDataPlaneCreateRequest.ImageRegistry;

  /**
   * MTUBytes is the VPC network's MTU, 1300 to 8896, for example 1440 to match a
   * peered network or interconnect. Defaults to GCP's 1460.
   */
  mtu_bytes?: number;

  /**
   * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
   * When true on AWS with byovpc, public_subnet_ids is required.
   */
  public_load_balancer?: boolean;

  /**
   * Deploy LangSmith sandboxes in the data plane. Defaults to false.
   */
  sandboxes_enabled?: boolean;
}

export namespace GcpDataPlaneCreateRequest {
  /**
   * ImageRegistry is an Artifact Registry Docker repository in gcp_project_id that
   * LangSmith copies its images into, for the data plane to pull them from. The
   * customer creates it. With byoiam_enabled, the customer also creates the
   * langsmith-image-mirror service account and gives it
   * roles/artifactregistry.writer on the repository; otherwise LangSmith grants
   * that. LangSmith never deletes images from it. Until a rollout first copies the
   * images, the data plane pulls them from LangSmith's registry. Omit it to always
   * pull from LangSmith's registry.
   */
  export interface ImageRegistry {
    /**
     * Location is the repository's location, such as us-central1.
     */
    location: string;

    /**
     * RepositoryID is the repository's ID: 1 to 63 lowercase letters, digits or
     * hyphens, starting with a letter and ending with a letter or digit.
     */
    repository_id: string;
  }
}

export interface DataPlaneListResponse {
  data_planes?: Array<DataPlane>;
}

export type DataPlaneCreateParams =
  | DataPlaneCreateParams.AwsDataPlaneCreateRequest
  | DataPlaneCreateParams.AzureDataPlaneCreateRequest
  | DataPlaneCreateParams.GcpDataPlaneCreateRequest;

export declare namespace DataPlaneCreateParams {
  export interface AwsDataPlaneCreateRequest {
    /**
     * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
     * letter or digit, not starting with internal, and unique in the organization. On
     * GCP: at most 21 characters, starting with a letter.
     */
    name: string;

    /**
     * Region must be a region that this control plane allows. On AWS it needs at least
     * 2 availability zones.
     */
    region: string;

    /**
     * RoleARN is the customer IAM role that LangSmith assumes to create the data
     * plane: arn:aws:iam::<account ID>:role/<name>.
     */
    role_arn: string;

    /**
     * AdditionalTags go on every AWS resource that LangSmith creates. At most 40, with
     * unique case-insensitive keys. Reserved keys such as Name, managed_by and aws:\*
     * are refused.
     */
    additional_tags?: Array<AwsDataPlaneCreateRequest.AdditionalTag>;

    /**
     * BYOIAM uses IAM roles from the LangSmith BYOIAM Terraform module instead of
     * roles that LangSmith creates. Off by default.
     */
    byoiam?: AwsDataPlaneCreateRequest.Byoiam;

    /**
     * BYOVPC deploys into an existing customer VPC instead of creating one. vpc_cidr
     * must then be omitted.
     */
    byovpc?: AwsDataPlaneCreateRequest.Byovpc;

    /**
     * CustomDomain serves the data plane at a customer hostname. It cannot change
     * after creation.
     */
    custom_domain?: AwsDataPlaneCreateRequest.CustomDomain;

    /**
     * CustomerManagedKeys encrypts data plane storage with customer-managed KMS keys.
     */
    customer_managed_keys?: AwsDataPlaneCreateRequest.CustomerManagedKeys;

    /**
     * Use a public EKS API endpoint restricted to LangSmith control-plane egress IPs
     * instead of creating a managed PrivateLink endpoint service. Defaults to false.
     */
    eks_api_privatelink_disabled?: boolean;

    /**
     * Ingress restricts inbound access to the data plane load balancer.
     */
    ingress?: AwsDataPlaneCreateRequest.Ingress;

    /**
     * SandboxesEnabled turns on sandboxes when the data plane is created. Defaults to
     * false.
     */
    is_sandboxes_enabled?: boolean;

    /**
     * LoadBalancerType is NLB (default) or ALB. Choose ALB to attach your own AWS WAF
     * web ACL.
     */
    load_balancer_type?: 'NLB' | 'ALB';

    /**
     * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
     * When true on AWS with byovpc, public_subnet_ids is required.
     */
    public_load_balancer?: boolean;

    /**
     * Tier selects the initial size and availability of the data plane. DEV is smaller
     * and not highly available. Defaults to PROD. The tier applies only at creation
     * and is not returned when the data plane is read.
     */
    tier?: 'PROD' | 'DEV';

    /**
     * TraceStorage selects the run and trace store. Defaults to SMITHDB.
     */
    trace_storage?: 'CLICKHOUSE' | 'SMITHDB';

    /**
     * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
     * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
     * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
     */
    vpc_cidr?: string;
  }

  export namespace AwsDataPlaneCreateRequest {
    export interface AdditionalTag {
      key: string;

      value?: string;
    }

    /**
     * BYOIAM uses IAM roles from the LangSmith BYOIAM Terraform module instead of
     * roles that LangSmith creates. Off by default.
     */
    export interface Byoiam {
      /**
       * Use customer-managed IAM roles created by the LangSmith BYOIAM Terraform module.
       */
      is_enabled?: boolean;

      /**
       * Custom names of the customer-managed IAM resources. Requires is_enabled.
       */
      resource_names?: Byoiam.ResourceNames;
    }

    export namespace Byoiam {
      /**
       * Custom names of the customer-managed IAM resources. Requires is_enabled.
       */
      export interface ResourceNames {
        /**
         * Name of the Karpenter node instance profile. Supply the module's
         * karpenter_instance_profile_name output.
         */
        karpenter_instance_profile_name?: string;

        /**
         * Role names keyed by role, such as eks-cluster-role. Supply the module's
         * role_names output.
         */
        role_names?: { [key: string]: string };
      }
    }

    /**
     * BYOVPC deploys into an existing customer VPC instead of creating one. vpc_cidr
     * must then be omitted.
     */
    export interface Byovpc {
      /**
       * PrivateAppSubnetIDs are 2 or 3 unique private subnets for application workloads.
       */
      private_app_subnet_ids?: Array<string>;

      /**
       * PrivateDBSubnetIDs are 2 or 3 unique private subnets for databases. They may
       * repeat private_app_subnet_ids.
       */
      private_db_subnet_ids?: Array<string>;

      /**
       * PublicSubnetIDs are up to 3 public subnets for an internet-facing load balancer,
       * required when public_load_balancer is true. They cannot also be private subnets.
       */
      public_subnet_ids?: Array<string>;

      /**
       * VPCID is the ID of the existing VPC, for example vpc-0123456789abcdef0.
       */
      vpc_id?: string;
    }

    /**
     * CustomDomain serves the data plane at a customer hostname. It cannot change
     * after creation.
     */
    export interface CustomDomain {
      /**
       * CertificateARN is an ISSUED ACM certificate for hostname and \*.hostname, in the
       * data plane region and role_arn account, tagged managed_by=langsmith.
       */
      certificate_arn: string;

      /**
       * Hostname, such as langsmith.example.com. Point it and \*.hostname at the load
       * balancer. LangSmith creates no public DNS records.
       */
      hostname: string;
    }

    /**
     * CustomerManagedKeys encrypts data plane storage with customer-managed KMS keys.
     */
    export interface CustomerManagedKeys {
      /**
       * KMS key ARN that encrypts S3, EBS, EKS secrets, RDS, ElastiCache, and Secrets
       * Manager secrets. Must be in the data plane region.
       */
      key_arn?: string;

      /**
       * KMS key ARNs keyed by service: s3, ebs, eks, rds, elasticache, or
       * secretsmanager. Each overrides key_arn for its service. Without key_arn,
       * services not listed keep AWS-managed encryption.
       */
      service_key_arns?: { [key: string]: string };
    }

    /**
     * Ingress restricts inbound access to the data plane load balancer.
     */
    export interface Ingress {
      /**
       * IPv4 CIDR blocks allowed to reach the data plane load balancer on port 443.
       * Empty allows all sources. On AWS, a private load balancer also always allows the
       * data plane VPC CIDR. On GCP, the load balancer also always allows the cluster's
       * node and pod CIDRs.
       */
      allowed_source_cidrs?: Array<string>;
    }
  }

  export interface AzureDataPlaneCreateRequest {
    /**
     * EntraTenantID is the Microsoft Entra tenant of the resource group.
     */
    azure_entra_tenant_id: string;

    /**
     * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
     * letter or digit, not starting with internal, and unique in the organization. On
     * GCP: at most 21 characters, starting with a letter.
     */
    name: string;

    /**
     * Region must be a region that this control plane allows. On AWS it needs at least
     * 2 availability zones.
     */
    region: string;

    /**
     * ResourceGroupID is /subscriptions/<subscription ID>/resourceGroups/<name>: the
     * group that the LangSmith BYOC Terraform module created for this data plane. It
     * must contain only the data plane Key Vault. LangSmith deletes the group when the
     * data plane is deleted.
     */
    resource_group_id: string;

    /**
     * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
     * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
     * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
     */
    vpc_cidr: string;

    /**
     * AdditionalTags are added to every Azure resource that LangSmith creates. Azure
     * allows only 15 tags on DNS resources, so the limit is 14 plus the managed_by
     * system tag.
     */
    additional_tags?: Array<AzureDataPlaneCreateRequest.AdditionalTag>;

    /**
     * Use customer-managed identities created by the LangSmith BYOC Terraform module
     * with byo_iam = true. LangSmith then needs no User Access Administrator
     * assignment on the resource group.
     */
    byoiam?: AzureDataPlaneCreateRequest.Byoiam;

    /**
     * CustomHostname is the data plane hostname, such as langsmith.example.com. Write
     * the certificate chain and the unencrypted PKCS#8 key as one PEM secret,
     * langsmith-tls, in the data plane Key Vault. Point the hostname and \*.hostname
     * at the ingress address. LangSmith makes no DNS records and no certificates for
     * it. It cannot change after creation. Omit it for
     * <data plane ID>.<LangSmith BYOC zone>.
     */
    custom_hostname?: string;

    /**
     * PrivateLink adds an Azure Private Link Service, so private endpoints in other
     * VNets reach the data plane without peering. Requires a private load balancer.
     * Defaults to false.
     */
    private_link?: boolean;

    /**
     * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
     * When true on AWS with byovpc, public_subnet_ids is required.
     */
    public_load_balancer?: boolean;

    /**
     * SandboxesEnabled deploys LangSmith sandboxes in the data plane. Defaults to
     * false: an idle sandbox host is one node that runs all the time.
     */
    sandboxes_enabled?: boolean;

    /**
     * Tier selects the initial size and availability of the data plane. PROD adds a
     * zone-redundant PostgreSQL standby where the region supports it. DEV is smaller
     * and not highly available. Defaults to PROD. The tier applies only at creation
     * and is not returned when the data plane is read.
     */
    tier?: 'PROD' | 'DEV';
  }

  export namespace AzureDataPlaneCreateRequest {
    export interface AdditionalTag {
      key: string;

      value?: string;
    }

    /**
     * Use customer-managed identities created by the LangSmith BYOC Terraform module
     * with byo_iam = true. LangSmith then needs no User Access Administrator
     * assignment on the resource group.
     */
    export interface Byoiam {
      /**
       * True when the customer created the data plane IAM resources.
       */
      is_enabled?: boolean;
    }
  }

  export interface GcpDataPlaneCreateRequest {
    /**
     * ProjectID is the customer project that hosts the data plane.
     */
    gcp_project_id: string;

    /**
     * Name is 1 to 24 lowercase letters, digits or hyphens, starting and ending with a
     * letter or digit, not starting with internal, and unique in the organization. On
     * GCP: at most 21 characters, starting with a letter.
     */
    name: string;

    /**
     * ProvisionerServiceAccount is the customer service account that the control plane
     * impersonates to create the data plane resources. It must be in the project, and
     * its description must be the organization's external ID.
     */
    provisioner_service_account: string;

    /**
     * Region must be a region that this control plane allows. On AWS it needs at least
     * 2 availability zones.
     */
    region: string;

    /**
     * VPCCIDR is the IPv4 range of the network that LangSmith creates: a /16 to /18
     * inside 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Required, except on AWS with
     * byovpc, where it must be omitted. On GCP a /18 must not overlap 192.168.0.0/18.
     */
    vpc_cidr: string;

    /**
     * Use customer-managed service accounts created by the LangSmith GCP BYOC
     * Terraform module with byo_iam = true.
     */
    byoiam_enabled?: boolean;

    /**
     * CertificateSecretID is a Secret Manager secret in gcp_project_id, whose ID
     * starts with ls- and is at most 100 characters, with the customer's certificate
     * for custom_hostname and \*.custom_hostname: the certificate chain and the
     * unencrypted private key as one PEM. The data plane reads its latest version
     * every hour, so the customer renews it by adding a version. The data plane does
     * not wait for it. Required with custom_hostname. It cannot change after creation.
     */
    certificate_secret_id?: string;

    /**
     * CustomHostname is the data plane hostname, such as langsmith.example.com.
     * Requires certificate_secret_id. The data plane lists the DNS records to add: the
     * hostname, and \*.hostname for scale-to-zero deployments, to the ingress address.
     * LangSmith makes no public DNS records and no certificate for it. It cannot
     * change after creation. Omit it for <data plane ID>.<LangSmith BYOC zone>.
     */
    custom_hostname?: string;

    /**
     * ImageRegistry is an Artifact Registry Docker repository in gcp_project_id that
     * LangSmith copies its images into, for the data plane to pull them from. The
     * customer creates it. With byoiam_enabled, the customer also creates the
     * langsmith-image-mirror service account and gives it
     * roles/artifactregistry.writer on the repository; otherwise LangSmith grants
     * that. LangSmith never deletes images from it. Until a rollout first copies the
     * images, the data plane pulls them from LangSmith's registry. Omit it to always
     * pull from LangSmith's registry.
     */
    image_registry?: GcpDataPlaneCreateRequest.ImageRegistry;

    /**
     * MTUBytes is the VPC network's MTU, 1300 to 8896, for example 1440 to match a
     * peered network or interconnect. Defaults to GCP's 1460.
     */
    mtu_bytes?: number;

    /**
     * PublicLoadBalancer makes the load balancer internet-facing. Defaults to false.
     * When true on AWS with byovpc, public_subnet_ids is required.
     */
    public_load_balancer?: boolean;

    /**
     * Deploy LangSmith sandboxes in the data plane. Defaults to false.
     */
    sandboxes_enabled?: boolean;
  }

  export namespace GcpDataPlaneCreateRequest {
    /**
     * ImageRegistry is an Artifact Registry Docker repository in gcp_project_id that
     * LangSmith copies its images into, for the data plane to pull them from. The
     * customer creates it. With byoiam_enabled, the customer also creates the
     * langsmith-image-mirror service account and gives it
     * roles/artifactregistry.writer on the repository; otherwise LangSmith grants
     * that. LangSmith never deletes images from it. Until a rollout first copies the
     * images, the data plane pulls them from LangSmith's registry. Omit it to always
     * pull from LangSmith's registry.
     */
    export interface ImageRegistry {
      /**
       * Location is the repository's location, such as us-central1.
       */
      location: string;

      /**
       * RepositoryID is the repository's ID: 1 to 63 lowercase letters, digits or
       * hyphens, starting with a letter and ending with a letter or digit.
       */
      repository_id: string;
    }
  }
}

export interface DataPlaneUpdateParams {
  /**
   * Firewall changes the outbound firewall. AWS only; fails when the firewall is
   * disabled. Omitted fields keep their value.
   */
  firewall?: DataPlaneUpdateParams.Firewall;

  /**
   * FleetOIDC changes the Fleet OIDC authentication settings. Not supported for GCP
   * data planes. Omitted fields keep their value.
   */
  fleet_oidc?: DataPlaneUpdateParams.FleetOidc;

  /**
   * Ingress is supported for AWS and GCP data planes. Ingress replaces the current
   * allowed source CIDR list.
   */
  ingress?: DataPlaneUpdateParams.Ingress;

  /**
   * MaintenanceWindow is a weekly UTC window such as sun:02:00-sun:04:00, starting
   * on the hour. It lasts 2 hours on AWS and GCP, or 4 hours on Azure.
   */
  maintenance_window?: string;

  /**
   * SandboxHosts changes the sandbox host pool size. AWS only; fails when sandboxes
   * are off. Omitted fields keep their value.
   */
  sandbox_hosts?: DataPlaneUpdateParams.SandboxHosts;

  /**
   * TTL changes blob retention. Not supported for GCP data planes. Omitted fields
   * keep their value.
   */
  ttl?: DataPlaneUpdateParams.Ttl;
}

export namespace DataPlaneUpdateParams {
  /**
   * Firewall changes the outbound firewall. AWS only; fails when the firewall is
   * disabled. Omitted fields keep their value.
   */
  export interface Firewall {
    /**
     * AllowHTTP allows outbound plain HTTP in addition to HTTPS. Keeps its value when
     * omitted.
     */
    allow_http?: boolean;

    /**
     * AllowedCidrs replaces the map of IPv4 CIDRs that workloads may reach to their
     * allowed TCP ports: up to 500 CIDRs, each with 1 to 20 unique ports. Keeps its
     * value when omitted.
     */
    allowed_cidrs?: { [key: string]: Array<number> };

    /**
     * AllowedDomains replaces the domains that workloads may reach: up to 500 unique
     * lowercase domains, including .aws.langchain-byoc.com. A leading dot also matches
     * subdomains. Keeps its value when omitted.
     */
    allowed_domains?: Array<string>;
  }

  /**
   * FleetOIDC changes the Fleet OIDC authentication settings. Not supported for GCP
   * data planes. Omitted fields keep their value.
   */
  export interface FleetOidc {
    /**
     * Audience is the audience that tokens must carry. Keeps its value when omitted.
     */
    audience?: string;

    /**
     * EmailClaim is the token claim that holds the user email. Keeps its value when
     * omitted.
     */
    email_claim?: string;

    /**
     * GroupsClaim is the token claim that holds the user groups. Keeps its value when
     * omitted.
     */
    groups_claim?: string;

    /**
     * Enabled turns Fleet OIDC on or off. Enabling requires issuer_url and audience,
     * already set or sent here. Keeps its value when omitted.
     */
    is_enabled?: boolean;

    /**
     * IssuerURL is the provider's HTTPS issuer URL, without credentials, query or
     * fragment. Keeps its value when omitted.
     */
    issuer_url?: string;

    /**
     * Provider is a label for the identity provider. Keeps its value when omitted.
     */
    provider?: string;

    /**
     * SubjectClaim is the token claim that identifies the user. Keeps its value when
     * omitted.
     */
    subject_claim?: string;

    /**
     * TenantClaim is the claim that selects a workspace through tenant_mappings.
     * Required when enabled with mappings. Keeps its value when omitted.
     */
    tenant_claim?: string;

    /**
     * TenantMappings maps tenant claim values to workspace UUIDs, at most 500.
     * Replaces the whole map; an empty object clears it. Keeps its value when omitted.
     */
    tenant_mappings?: { [key: string]: string };
  }

  /**
   * Ingress is supported for AWS and GCP data planes. Ingress replaces the current
   * allowed source CIDR list.
   */
  export interface Ingress {
    /**
     * IPv4 CIDR blocks allowed to reach the data plane load balancer on port 443.
     * Empty allows all sources. On AWS, a private load balancer also always allows the
     * data plane VPC CIDR. On GCP, the load balancer also always allows the cluster's
     * node and pod CIDRs.
     */
    allowed_source_cidrs?: Array<string>;
  }

  /**
   * SandboxHosts changes the sandbox host pool size. AWS only; fails when sandboxes
   * are off. Omitted fields keep their value.
   */
  export interface SandboxHosts {
    /**
     * HeadroomHosts is how many empty hosts are kept ready above current need, from 0
     * to max_hosts. Keeps its value when omitted.
     */
    headroom_hosts?: number;

    /**
     * MaxHosts is the most sandbox hosts the pool scales up to, at least min_hosts and
     * at most max_hosts_limit. Keeps its value when omitted.
     */
    max_hosts?: number;

    /**
     * MinHosts is the fewest sandbox hosts kept running, at least 1 and at most
     * max_hosts. Keeps its value when omitted.
     */
    min_hosts?: number;
  }

  /**
   * TTL changes blob retention. Not supported for GCP data planes. Omitted fields
   * keep their value.
   */
  export interface Ttl {
    /**
     * Enabled turns blob retention on or off. Keeps its value when omitted.
     */
    enabled?: boolean;

    /**
     * LongDays is the long blob retention period in days. Must be greater than zero.
     * Keeps its value when omitted.
     */
    long_days?: number;

    /**
     * ShortDays is the short retention in days, greater than zero and at most
     * long_days (the stored value when long_days is omitted). Keeps its value when
     * omitted.
     */
    short_days?: number;
  }
}

export interface DataPlaneListParams {
  /**
   * Response view. Specify once; omit for the full resource.
   */
  view?: 'FULL' | 'SUMMARY';
}

export declare namespace DataPlanes {
  export {
    type AwsDataPlaneCreateRequest as AwsDataPlaneCreateRequest,
    type AzureDataPlaneCreateRequest as AzureDataPlaneCreateRequest,
    type DataPlane as DataPlane,
    type GcpDataPlaneCreateRequest as GcpDataPlaneCreateRequest,
    type DataPlaneListResponse as DataPlaneListResponse,
    type DataPlaneCreateParams as DataPlaneCreateParams,
    type DataPlaneUpdateParams as DataPlaneUpdateParams,
    type DataPlaneListParams as DataPlaneListParams,
  };
}
