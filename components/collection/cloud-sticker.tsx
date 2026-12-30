export function CloudSticker({
  color = "#F4C6D7",
  eyeColor = "#00BFBC",
  mouthColor = "#FF9A2A",
  className,
  title,
}: {
  color?: string;
  eyeColor?: string;
  mouthColor?: string;
  className?: string;
  title?: string;
}) {
  return (
    <svg className={className} role={title ? "img" : "presentation"} aria-label={title} aria-hidden={title ? undefined : true} version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" x="0px" y="0px"
	 width="324px" height="216px" viewBox="-18 108 324 216" enableBackground="new -18 108 324 216" xmlSpace="preserve">
      {title ? <title>{title}</title> : null}
<g>
	<g>
		<ellipse fill={color} fill-opacity="0.95" cx="144" cy="243.53" rx="127.06" ry="76.235"/>
		<circle fill={color} fill-opacity="0.95" cx="59.294" cy="226.588" r="59.293"/>
		<circle fill={color} fill-opacity="0.95" cx="228.705" cy="226.588" r="59.293"/>
		<circle fill={color} fill-opacity="0.95" cx="101.647" cy="184.235" r="59.294"/>
		<circle fill={color} fill-opacity="0.95" cx="177.883" cy="175.765" r="63.53"/>
		<ellipse opacity="0.35" fill="#FFFFFF" enableBackground="new    " cx="114.353" cy="192.706" rx="42.354" ry="25.411"/>
		<circle opacity="0.25" fill="#FFFFFF" enableBackground="new    " cx="186.353" cy="167.295" r="16.941"/>
	</g>
	<ellipse opacity="0.55" fill="#CC7F95" enableBackground="new    " cx="84.474" cy="260.47" rx="16.095" ry="9.741"/>
	<ellipse opacity="0.55" fill="#CC7F95" enableBackground="new    " cx="207.529" cy="260.47" rx="16.095" ry="9.741"/>
	<path fill={eyeColor} d="M225.914,245.79c-1.109,0.454-1.852,0.721-3.031,0.427c-3.85-0.971-3.077-3.925-2.756-6.977
		c0.967-9.179-7.262-16.062-16.11-15.115c-6.248,0.669-12.106,6.118-11.966,12.65c0.015,0.668,0.085,1.33,0.105,1.995
		c0.055,1.947-1.007,3.861-3.092,4.141c-5.031,0.672-5.148-4.663-4.547-8.235c2.045-12.131,12.867-19.314,24.845-17.826
		c8.483,1.057,16.218,7.83,18.094,16.248c0.15,0.683,0.288,1.367,0.435,2.051c0.008,0.598,0.084,1.19,0.114,1.788
		c0.123,2.341,0.009,6.507-1.727,8.34C226.074,245.488,226.031,245.547,225.914,245.79z"/>
	<path fill={mouthColor} d="M166.388,276.104c-1.09,1.556-0.915,1.9-2.526,3.937c-10.643,13.456-31.577,11.19-38.095-4.971
		c-1.396-3.471-3.29-14.207,0.969-16.398c2.342-1.199,4.725-0.121,5.266,2.445c1.004,4.745,1.739,9.988,7.028,11.828
		c4.209,1.463,9.882,1.551,13.897-0.516c3.414-2.16,4.429-4.19,6.751-7.248c2.008-2.646,5.9-5.059,7.959-1.007
		C169.396,267.632,167.7,272.793,166.388,276.104z"/>
	<path fill={eyeColor} d="M83.799,213.041c9.939-0.573,19.391,5.291,22.608,14.834c1.186,3.522,2.981,15.412-2.961,15.702
		c-0.458,0.023-0.897-0.039-1.329-0.205c-3.446-1.333-2.243-4.886-2.135-7.653c0.452-11.521-11.881-19.016-21.884-13.308
		c-3.537,2.016-7.44,6.713-7.1,11.021c0.159,1.99,0.464,3.888-1.52,5.121c-3.371,2.098-6.03-0.488-6.187-3.952
		C62.78,223.442,72.898,213.673,83.799,213.041z"/>
</g>
</svg>
  );
}
