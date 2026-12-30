export default function Page(){return <main>{[320,390].map(width=><iframe key={width} width={width} height={844} title={"Editor "+width} src="/studio/check-static"/>)}</main>}
